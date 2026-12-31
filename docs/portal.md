# OpenVez portal

[Source](../apps/portal/index.html) · [Pages configuration](https://github.com/cristiano-andrade/openvez/settings/pages)

The static portal in `apps/portal` is the source for the GitHub Pages project site. Its initial files match the second published OpenVez portal snapshot. The empty `.nojekyll` file requests plain static hosting. The original ChatGPT Site is separate. Changes between hosts are not synchronized.

The portal includes the two language catalogs, seven product descriptions, an illustrated poster and the My Turn demonstration. The demonstration uses the browser speech service if requested. Voice availability and processing depend on the device. This snapshot is separate from the planned offline Rust PWA.

## Check a change

Serve the directory with `python3 -m http.server 8000 --bind 127.0.0.1 --directory apps/portal` and open `http://127.0.0.1:8000/`. No build or package installation is needed. Keep every URL relative so the site works under `/openvez/`.

Check both languages, the seven product dialogs, the six message choices, correction, confirmation, large type, missing audio, preferences, the poster download and the mobile menu. Test keyboard focus, Escape, narrow screens and local asset loading. Never add analytics or personal information.

## Publish a reviewed revision

Use **Deploy from a branch** with **gh-pages** and **/(root)** in Pages settings. The deployment branch must contain only the portal files. The root of the main branch includes development documents and is not a web root.

After review, the following commands publish the exact portal tree from the remote default branch. They preserve deployment history and skip unchanged content. Run them in a Git checkout of this repository with push access and Git identity configured.

```sh
set -eu
git fetch origin main gh-pages
source_commit=$(git rev-parse origin/main)
portal_tree=$(git rev-parse "$source_commit:apps/portal")
previous=$(git rev-parse origin/gh-pages)
git cat-file -e "$portal_tree:index.html"
git cat-file -e "$portal_tree:.nojekyll"
if [ "$portal_tree" != "$(git rev-parse "$previous^{tree}")" ]; then
  release=$(git commit-tree "$portal_tree" -p "$previous" -m "deploy: publish portal from $source_commit")
  git push origin "$release:refs/heads/gh-pages"
fi
```

Check the [Pages runs](https://github.com/cristiano-andrade/openvez/actions) and verify the public page in a fresh browser. A branch update alone does not confirm deployment.
