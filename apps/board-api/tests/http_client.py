"""Build a TypeScript consumer outside the repository using only the staged tarball."""

import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from postgres import APP, BOARD, FIRST, ROOT, SECOND, TOKENS, database, service


def install(package, folder):
    (archive,) = package.glob("*.tgz")
    project = folder / "consumer"
    project.mkdir()
    (project / "package.json").write_text('{"private":true}')
    env = dict(os.environ, NODE_PATH="", npm_config_cache=str(folder / "npm"))
    subprocess.run(
        [
            "npm",
            "install",
            "--offline",
            "--ignore-scripts",
            "--no-save",
            "--no-package-lock",
            "--no-fund",
            "--no-audit",
            archive,
        ],
        cwd=project,
        env=env,
        check=True,
    )
    return project, env


def check(package):
    subprocess.run(["cargo", "build", "--frozen", "-p", "openvez-board-api"], cwd=ROOT, check=True)
    with tempfile.TemporaryDirectory(prefix="openvez-client-") as tmp:
        folder = Path(tmp)
        project, env = install(package, folder)
        shutil.copy(ROOT / "examples/http-typescript/main.ts", project)
        shutil.copy(APP / "tests/client.cjs", project)
        subprocess.run(
            ["tsc", "--strict", "--target", "ES2022", "--module", "Node16", "main.ts"],
            cwd=project,
            env=env,
            check=True,
        )

        def run(port, offline):
            data = dict(
                url=f"http://127.0.0.1:{port}",
                tokens=TOKENS,
                offline=offline,
                original=BOARD,
                remote=FIRST,
                local=SECOND,
            )
            subprocess.run(
                ["node", "client.cjs"],
                input=json.dumps(data),
                text=True,
                cwd=project,
                env=env,
                timeout=30,
                check=True,
            )

        with database(folder):
            with service(folder) as port:
                run(port, offline=False)
            run(port, offline=True)


if __name__ == "__main__":
    check(Path(sys.argv[1]).resolve())
