"""Build a static Talk ZIP from a clean checkout. No registry or release upload."""

import argparse
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import zipfile

WEB = Path(__file__).resolve().parent
ROOT = WEB.parents[1]
TARGET = "wasm32-unknown-unknown"


def output(*cmd):
    return subprocess.check_output(cmd, cwd=ROOT, text=True).strip()


def clean_revision():
    if output("git", "status", "--porcelain", "--untracked-files=normal"):
        raise ValueError("Commit or set aside local changes before packaging Talk.")
    return output("git", "rev-parse", "HEAD")


def build(*, pages_dist=None):
    # Panic locations in Wasm otherwise disclose the build machine's directories.
    cargo = Path(os.environ.get("CARGO_HOME", Path.home() / ".cargo")).resolve()
    paths = [(Path.home(), "home"), (cargo, "cargo"), (ROOT, "source")]
    flags = "\x1f".join(f"--remap-path-prefix={path}={name}" for path, name in paths)
    command = ["trunk", "build", "--release", "--offline", "--skip-version-check"]
    if pages_dist:
        command.extend(["--dist", str(pages_dist)])
    subprocess.run(
        command,
        cwd=WEB,
        check=True,
        env={
            **os.environ,
            "CARGO_ENCODED_RUSTFLAGS": flags,
            "OPENVEZ_PAGES": "1" if pages_dist else "0",
        },
    )


def site_files(dist, revision):
    # Only ship the files covered by the offline release, never the entire build directory.
    worker = (dist / "sw.js").read_bytes()
    release_line, assets_line, body = worker.split(b";\n", 2)
    release = json.loads(release_line.removeprefix(b"const release = "))
    assets = json.loads(assets_line.removeprefix(b"const assets = "))
    compact = json.dumps(assets, separators=(",", ":")).encode()
    expected = base64.b64encode(hashlib.sha256(compact + body).digest()).decode()
    if (
        release != expected
        or body != (WEB / "worker.js").read_bytes()
        or not worker.startswith(b"const release = ")
        or not assets_line.startswith(b"const assets = ")
    ):
        raise ValueError("Invalid service worker or release manifest")
    files = {"site/sw.js": worker}
    for name, integrity in assets.items():
        path = dist / name
        if (
            not re.fullmatch(r"(?:[\w-]+/)*[\w-]+\.[\w-]+", name)
            or path.resolve() != path.absolute()
        ):
            raise ValueError("Invalid offline asset path")
        data = path.read_bytes()
        if any(
            os.fsencode(prefix) in data for prefix in (ROOT, Path.home()) if len(str(prefix)) > 1
        ):
            raise ValueError(f"Local path in {name}")
        if integrity != "sha256-" + base64.b64encode(hashlib.sha256(data).digest()).decode():
            raise ValueError(f"Integrity check failed for {name}")
        files["site/" + name] = data
    if not any(name.endswith(".wasm") for name in assets) or "manifest.webmanifest" not in assets:
        raise ValueError("Incomplete offline asset list")
    tag = re.search(rb'data-ov-revision="([0-9a-f]{12,64})"', files["site/index.html"])
    if not tag or not revision.startswith(tag[1].decode()):
        raise ValueError("The board was not built from the requested revision")
    return files


def notices():
    """Include runtime crates for the web target, excluding native tools and servers."""
    docs = Path(output("rustc", "--print", "sysroot")) / "share/doc/rust"
    files = {"licenses/rust-library.html": (docs / "COPYRIGHT-library.html").read_bytes()}
    for path in (ROOT / "docs/brand/fonts").glob("LICENSE-*.txt"):
        files["licenses/" + path.name] = path.read_bytes()
    tree = output(
        "cargo",
        "tree",
        "-p",
        "openvez-web",
        "--locked",
        "--offline",
        "--target",
        TARGET,
        "--prefix",
        "none",
        "--edges",
        "normal,no-proc-macro",
    )
    used = {tuple(row.split()[:2]) for row in tree.splitlines()}
    metadata = json.loads(
        output(
            "cargo",
            "metadata",
            "--locked",
            "--offline",
            "--format-version",
            "1",
            "--filter-platform",
            TARGET,
        )
    )
    index = []
    for package in metadata["packages"]:
        name, version = package["name"], package["version"]
        key = name, "v" + version
        if key not in used:
            continue
        used.remove(key)
        if not package["source"]:
            continue
        base = Path(package["manifest_path"]).parent
        prefix = f"licenses/{name}-{version}/"
        index.append(f"{name} {version} | {package['license']} | {package['repository'] or ''}")
        texts = {
            p.name: p.read_bytes()
            for p in base.iterdir()
            if p.is_file()
            and p.name.lower().startswith(
                ("license", "licence", "copyright", "copying", "notice", "unlicense")
            )
        }
        # Some crates ship the notice in source or only at their repository root.
        if not texts:
            if name == "qrcodegen":
                texts["LICENSE"] = (base / "src/lib.rs").read_bytes().split(b"*/", 1)[0] + b"*/\n"
            elif "Apache-2.0" in (package["license"] or "").split(" OR "):
                texts["LICENSE-APACHE"] = (ROOT / "LICENSE").read_bytes()
            elif package["license"] == "MIT":
                project = (
                    "leptos"
                    if package["repository"] == "https://github.com/leptos-rs/leptos"
                    else name
                )
                texts["LICENSE-MIT"] = (WEB / "licenses" / f"{project}-MIT.txt").read_bytes()
            else:
                raise ValueError(f"Missing license text for {name} {version}")
        files.update({prefix + filename: data for filename, data in texts.items()})
    if used:
        raise ValueError(f"Missing Cargo metadata for {sorted(used)}")
    files["licenses/index.txt"] = ("\n".join(sorted(index)) + "\n").encode()
    return files


def package(version, directory):
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+(?:-[a-zA-Z0-9.-]+)?", version):
        raise ValueError("Use a version such as 0.5.0-dev")
    revision = clean_revision()
    build()
    files = site_files(WEB / "dist", revision)
    files.update(notices())
    files["LICENSE"] = (ROOT / "LICENSE").read_bytes()
    files["README.md"] = (WEB / "SERVE.md").read_bytes()
    files["REVISION"] = (revision + "\n").encode()
    if clean_revision() != revision:
        raise ValueError("Checkout changed during packaging")
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        for name, data in sorted(files.items()):
            entry = zipfile.ZipInfo(name)  # Fixed timestamp, independent of the checkout.
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / f"openvez-talk-{version}-{revision[:12]}.zip"
    data = buffer.getvalue()
    path.write_bytes(data)
    checksum = hashlib.sha256(data).hexdigest()
    path.with_suffix(".zip.sha256").write_text(f"{checksum}  {path.name}\n", encoding="ascii")
    return path


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", default="0.5.0-dev")
    args = parser.parse_args()
    print(package(args.version, ROOT / "target/talk"))
