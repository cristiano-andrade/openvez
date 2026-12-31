# Portal

[Run the demo locally](../README.md#run-the-demo). The [static portal](../apps/portal/) uses plain HTML, CSS and JavaScript. Keep URLs relative so assets load under `/openvez/`.

## Check a change

- Check English and Brazilian Portuguese in the [interface](../apps/portal/content.js) and [message cards](../apps/portal/choices.js).
- Use the keyboard to choose, correct and confirm a message. Try Escape in dialogs. Check focus, large text, high contrast, the mobile menu and poster download.
- Turn audio off and check that the sentence stays visible. The demo uses the browser's speech service. The [planned Rust app](architecture/README.md) will offer audio only when a local voice is available.
- Check changes against the [brand guide](brand/README.md). Report tested browsers and assistive technologies, plus any gaps.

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
