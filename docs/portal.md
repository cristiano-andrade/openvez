# Portal

[Run the demo locally](../README.md#run-the-demo). The [static portal](../apps/portal/) uses plain HTML, CSS and JavaScript. Keep URLs relative so assets load under `/openvez/`.

## Check a change

Run `node scripts/check-portal.cjs` from the repository root with Node.js 22 or later. This offline check compares the eight products, bilingual text keys, six demo choices, local artwork, infographic dimensions and brand tokens. It needs no package installation.

- Check that the opening introduces OpenVez. **Explore OpenVez** leads to **What’s possible today**, with the direct launch link and prototype notice beside Talk. Open **Try it now** and choose **Look at photos**. Select **More time**, then **Pick up where I left off**. The sentence should return for review. Select **That’s not it**, choose **Drink water** and confirm. Try a pause before choosing, during review and after confirmation. Check all six choices in the dialog.
- Open the eight product dialogs. Check that each describes an everyday situation, the person’s choice and how the feature would help. Only OpenVez Talk should offer the My Turn prototype. Check the shared **Coming soon** description, the four groups and the status in all seven future product dialogs. The navigation, product cards and both infographics must present the same eight names in the same order. The contribution section links to GitHub and the developer documentation.
- Check that the situation comes before the feature description. For example, the Voice card should mention voice loss, the story should explain why the grandfather wants to keep telling stories, and the description should require his permission. The featured Talk card shows how a child who cannot communicate through speech can start a conversation. It is not one of the six preset demo choices. In **Settings → My cards**, make a card for the featured message, review it and save it. Check offline that choosing the card still requires confirmation. Verify the short Talk caption in print and its text alternative. Keep the planned personal voice in OpenVez Voice distinct from Talk’s local playback. Its creation requires the speaker’s permission.
- In both languages, open the infographic from the catalog and the About section. Check its text alternative, zoom, filename and downloaded image.
- Check English and Brazilian Portuguese in the [interface](../apps/portal/content.js) and [message cards](../apps/portal/choices.js).
- Use the keyboard to choose, correct and confirm a message. Try Escape in dialogs. Check focus, large text, high contrast, the mobile menu and poster download.
- Turn audio off and check that the sentence stays visible. The demo and the [Talk board](../apps/web/README.md) play audio only on request with a compatible local voice.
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

[GitHub Pages](https://github.com/cristiano-andrade/openvez/settings/pages) serves the root of `gh-pages` with HTTPS enforced. Keep `.nojekyll` and publish the two directories together.

| Address                                                   | What runs there                                                                       |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [Portal](https://cristiano-andrade.github.io/openvez/)    | Product catalog and demo. No service worker.                                          |
| [Talk](https://cristiano-andrade.github.io/openvez/talk/) | Installable board. Its manifest, worker and cached files stay under `/openvez/talk/`. |

**Launch OpenVez Talk** opens the board. **Back to OpenVez** leaves the turn and returns to the portal. The portal and board share an origin and storage quota. The portal uses its own display keys in local storage. Talk saves display settings in IndexedDB only on request. The board works in memory if storage is blocked.

Only the combined build reads the portal’s four display keys. A valid saved Talk record takes priority over the portal, then the browser defaults apply. Clearing the saved record restores those defaults, including portal settings if present. The portal never reads Talk storage. The link opens an empty turn and carries no preferences or choices in the URL.

The [first turn checks](../scripts/check-first-turn.cjs) run as part of the HTTPS check below. They use opposite browser and portal languages, verify exact text sizes up to 200%, and exercise an offline return with saved Talk settings.

After the offline notice, you can choose, pause, confirm and correct without a connection. Speech requires a local voice. The portal requires a connection. Pages offers no pairing controls or relay. Use the [session host](../apps/session-host/README.md) on a separate trusted origin to pair devices.

### Prepare the Pages PR

Start from a clean, reviewed source revision with the [web tools](../apps/web/README.md#run-the-browser-checks), Python 3.9+, OpenSSL and Git. Set `NODE_PATH` to the directory containing Playwright. The builder reads tracked portal files, builds Talk separately, verifies its offline manifest and adds license notices. Only the combined site enables the link between the two apps.

```sh
set -eu
git fetch origin gh-pages
previous=$(git rev-parse origin/gh-pages)
revision=$(git rev-parse HEAD)
work=$(mktemp -d)
site="$work/pages"
cargo fetch --locked
python3 apps/web/build_pages.py "$site"
node scripts/check-pages.cjs "$site"
gitdir=$(git rev-parse --absolute-git-dir)
tree=$(
  cd "$site"
  export GIT_DIR="$gitdir" GIT_WORK_TREE="$site" GIT_INDEX_FILE="$work/index"
  git add --force --all -- .
  git write-tree
)
git diff --stat "$previous" "$tree"
```

Check the diff for unexpected files and deletions. Preserve any existing custom domain or unrelated content. If the tree changed, open a PR against `gh-pages` with the source revision and previous Pages commit. Use the same shell.

```sh
branch="deploy/talk-$(git rev-parse --short=12 HEAD)"
release=$(git commit-tree "$tree" -p "$previous" -m "deploy: publish portal and Talk from $revision")
git push origin "$release:refs/heads/$branch"
gh pr create --base gh-pages --head "$branch" --title "Publish portal and Talk" \
  --body "Source $revision. Previous Pages commit $previous. Local HTTPS checks passed."
```

After approval and merge, check the [Pages run](https://github.com/cristiano-andrade/openvez/actions). Open both addresses in a fresh profile. Check the build ID in **Settings**, test both languages and reopen Talk offline. Verify that the portal has no worker controller. A successful source build alone cannot confirm publication.

### Caching and rollback

Pages controls response headers. The portal currently returns `Cache-Control: max-age=600` and an ETag. Check both addresses and `talk/sw.js` with `curl -I` after deployment. Allow for CDN cache expiry. On a server you control, use `Cache-Control: no-cache` for HTML, the manifest and the worker. Reserve long immutable caching for content-hashed files. Serve Wasm as `application/wasm`.

Talk bypasses the HTTP cache when checking its worker and downloading assets. An incomplete update leaves the current board usable. Close all Talk tabs and installed windows after the new worker downloads, then reopen and verify the revision.

To roll back, open a new PR against the latest `gh-pages` with the last working Pages tree. In the commands above set `tree=$(git rev-parse "$good^{tree}")` for that known good Pages commit and use a fresh branch and rollback message. Keep other changes made since that deployment. Check the restored revision online and offline. Never force-push. For the first deployment the previous tree is portal-only. Restoring it removes the public Talk route but cannot remove an installed worker. To recover installed boards, serve a corrected build at the same scope.
