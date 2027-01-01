"""Stage a reviewed portal and a local-only Talk board for the gh-pages branch."""

import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from package_talk import ROOT, build, clean_revision, notices, site_files


def portal_files():
    portal = ROOT / "apps/portal"
    files = {}
    # Ignore local files, including ignored credentials and untracked artwork.
    tracked = subprocess.check_output(["git", "ls-files", "-z"], cwd=portal, text=True)
    for name in tracked.split("\0")[:-1]:
        path = portal / name
        if path.resolve() != path or not path.is_file() or name.startswith("talk/"):
            raise ValueError(f"Unexpected portal entry: {name}")
        files[name] = path.read_bytes()
    if ".nojekyll" not in files or "sw.js" in files:
        raise ValueError("Expected a static portal without a root worker")
    # Keep the standalone demo usable without a sibling Talk build.
    marker = b'id="open-talk" hidden'
    if files["index.html"].count(marker) != 1:
        raise ValueError("Missing portal link")
    files["index.html"] = files["index.html"].replace(marker, b'id="open-talk"')
    return files


def license_files():
    # Serve third-party text outside the offline cache. Many crates share a license.
    texts = notices()
    rust = texts.pop("licenses/rust-library.html")
    index = texts.pop("licenses/index.txt")
    grouped = {}
    for name, text in sorted(texts.items()):
        grouped.setdefault(text, []).append(name.encode())
    parts = [(ROOT / "LICENSE").read_bytes(), index]
    for text, names in grouped.items():
        parts.extend([b"\n".join(names), text])
    return {"talk/licenses.txt": b"\n\n".join(parts), "talk/rust-library.html.txt": rust}


def stage(destination):
    revision = clean_revision()
    files = portal_files()
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.exists():
        raise ValueError("Choose a new directory for the Pages build")
    with TemporaryDirectory(dir=destination.parent) as tmp:
        dist = Path(tmp) / "dist"
        build(pages_dist=dist)
        assets = site_files(dist, revision)
        if b"data-ov-portal " not in assets["site/index.html"]:
            raise ValueError("Talk was built without portal navigation")
        files.update({"talk/" + key.removeprefix("site/"): data for key, data in assets.items()})
        files.update(license_files())
        if clean_revision() != revision:
            raise ValueError("Checkout changed during the Pages build")
        tree = Path(tmp) / "pages"
        for name, content in files.items():
            path = tree / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
        tree.rename(destination)
    print(f"Staged {revision} at {destination}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    stage(parser.parse_args().destination.resolve())
