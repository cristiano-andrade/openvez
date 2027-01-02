"""Check a versioned Talk ZIP and run the browser suite on its extracted site."""

import argparse
import hashlib
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
import zipfile

from package_talk import ROOT, clean_revision, package, site_files


class StaticPackage(unittest.TestCase):
    version = "0.5.0-dev"

    def test_release(self):
        revision = clean_revision()
        with tempfile.TemporaryDirectory() as tmp:
            second = package(self.version, Path(tmp))
            first = ROOT / "target/talk" / second.name
            self.assertTrue(first.is_file(), "Run python3 apps/web/package_talk.py first")
            digest = hashlib.sha256(first.read_bytes()).hexdigest()
            self.assertEqual(
                first.with_suffix(".zip.sha256").read_text(), f"{digest}  {first.name}\n"
            )
            self.assertEqual(hashlib.sha256(second.read_bytes()).hexdigest(), digest)

            site = Path(tmp) / "site"
            with zipfile.ZipFile(first) as archive:
                names = archive.namelist()
                self.assertEqual(len(names), len(set(names)))
                self.assertEqual(archive.read("REVISION").decode(), revision + "\n")
                for name in (
                    "LICENSE",
                    "README.md",
                    "licenses/LICENSE-Nunito.txt",
                    "licenses/LICENSE-DMSans.txt",
                    "licenses/index.txt",
                ):
                    self.assertTrue(archive.read(name))
                self.assertTrue(
                    all(
                        n in {"LICENSE", "README.md", "REVISION"}
                        or n.startswith(("site/", "licenses/"))
                        for n in names
                    )
                )
                archive.extractall(tmp)

            expected = site_files(site, revision)
            self.assertEqual(set(expected), {n for n in names if n.startswith("site/")})
            subprocess.run(
                ["node", "scripts/check-offline.cjs"],
                cwd=ROOT,
                check=True,
                env={**os.environ, "OPENVEZ_DIST": str(site)},
            )

            # Mutate only this temporary extraction.
            icon = site / "icons/talk-192.png"
            icon.write_bytes(b"changed")
            with self.assertRaisesRegex(ValueError, "Integrity check failed"):
                site_files(site, revision)
            icon.unlink()
            with self.assertRaises(FileNotFoundError):
                site_files(site, revision)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", default=StaticPackage.version)
    args, remaining = parser.parse_known_args()
    StaticPackage.version = args.version
    unittest.main(argv=[__file__, *remaining])
