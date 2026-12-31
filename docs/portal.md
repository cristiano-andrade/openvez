# Portal

[Run the demo locally](../README.md#run-the-demo). The [static portal](../apps/portal/) uses plain HTML, CSS and JavaScript. Keep URLs relative so assets load under `/openvez/`.

## Check a change

Run `node scripts/check-portal.cjs` from the repository root with Node.js 22 or later. This offline check compares the nine products, bilingual text keys, six demo choices, local artwork, infographic dimensions and brand tokens. It needs no package installation.

- Open the nine product dialogs. Only OpenVez Talk should offer the My Turn prototype. Check that the other eight products are marked as planned.
- In both languages, open the infographic from the catalog and the About section. Check its text alternative, zoom, filename and downloaded image.
- Check English and Brazilian Portuguese in the [interface](../apps/portal/content.js) and [message cards](../apps/portal/choices.js).
- Use the keyboard to choose, correct and confirm a message. Try Escape in dialogs. Check focus, large text, high contrast, the mobile menu and poster download.
- Turn audio off and check that the sentence stays visible. The demo uses the browser's speech service. The [planned Rust app](architecture/README.md) will offer audio only when a local voice is available.
- Check changes against the [brand guide](brand/README.md). Report tested browsers and assistive technologies, plus any gaps.

## Update the infographics

Edit the [portal copy](../apps/portal/content.js) and [product illustrations](../apps/portal/assets/products/) first. Keep the [institutional guide](brand/institutional.md) and [brand tokens](brand/tokens.json) in sync. The [renderer](../scripts/render-posters.cjs) reads both languages, local fonts and artwork. It writes the two 2160 × 2880 PNGs and their WebP previews in `apps/portal/assets`.

Only artwork maintainers need the rendering tools. These commands install them in a temporary directory. Serving the portal requires no build or Node packages.

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" --no-save --no-package-lock @napi-rs/canvas@0.1.100 sharp@0.35.6
NODE_PATH="$tools_dir/node_modules" node scripts/render-posters.cjs
node scripts/check-portal.cjs
```

Review the rendered text and images in both languages. Commit the updated PNGs and previews with the catalog. Keep rendering tools outside the published directory.

## Publish a reviewed revision

Maintainers publish only `apps/portal` to the root of `gh-pages`. Keep `.nojekyll`. [Pages settings](https://github.com/cristiano-andrade/openvez/settings/pages) should point to that branch.

<details>
<summary>Publish the portal from main</summary>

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

</details>
