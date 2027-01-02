# OpenVez Talk for the web

My Turn runs in the browser. [Leptos](src/main.rs) displays the board and [sends events](src/board.rs) to the same [Rust conversation](../../products/talk/src/transition.rs) used in the native tests. Choices stay in memory and clear when you leave.

## Use a static download

Open [GitHub Releases](https://github.com/cristiano-andrade/openvez/releases). Under **Assets**, save the ZIP whose name starts with `openvez-talk-` and its matching `.sha256` file in the same folder. The automatic source archives require a build.

Before extracting the ZIP, check the digest against the release notes. On Linux, run `sha256sum -c NAME.zip.sha256` with the actual file name. On macOS use `shasum -a 256 -c NAME.zip.sha256`. Stop if verification fails.

Extract into an empty folder and follow [the included instructions](SERVE.md). Only `site/` needs a web server. No Rust installation is needed to run the download. Use a separate origin for each installation. Chromium resolves the app ID to the origin root even when the board runs in a subdirectory.

To upgrade a hosted copy, keep the previous `site/` and replace the whole directory at once. If the update fails, restore the previous copy at the same address. Close all Talk windows, reopen online and compare **Settings → Talk build** with the start of `REVISION`. Check that the board reopens offline.

## Run locally

Install [rustup](https://rustup.rs/), [Trunk 0.22.3](https://github.com/trunk-rs/trunk/releases/tag/v0.22.3) and Node.js 22 or newer. Run these commands from the repository root. The first build downloads dependencies, wasm-bindgen and wasm-opt.

```sh
rustup target add wasm32-unknown-unknown
(cd apps/web && trunk build --release)
python3 -m http.server 3001 --bind 127.0.0.1 --directory apps/web/dist
```

Open [localhost:3001](http://127.0.0.1:3001/). Select English, then **Listen to music** and **That’s not it**. Choose **Drink water**, ask for **More time** and switch to Portuguese. Resume and confirm. The board should display “Quero beber água.”

For [two devices](../session-host/README.md), run the session host in place of the static server. You can keep using the board if the connection drops.

## Build and verify a download

Start with a clean Git checkout, Python 3.9+ and the [local build tools](#run-locally). Use the same pinned tools as [CI](../../.github/workflows/ci.yml). Once the dependencies are cached, packaging works offline.

```sh
cargo fetch --locked
python3 apps/web/package_talk.py
```

The ZIP and checksum appear in `target/talk/`. The default version is `0.5.0-dev`. Use `--version` to label an approved build. The name includes the commit prefix and `REVISION` contains the full commit ID. Packaging never creates a tag or publishes files.

With the [browser test dependencies](#run-the-browser-checks) on `NODE_PATH`, run `python3 apps/web/test_package.py`. For a versioned build, pass the same `--version` to both scripts. The test rebuilds the package, compares the ZIP bytes, installs Talk from the extracted site under `/talk/`, launches it offline and checks rejection of missing and modified assets. Compare builds on the same platform with matching compiler, Trunk, wasm-bindgen, wasm-opt, Python and zlib versions.

## Install on a phone

On the [portal](https://cristiano-andrade.github.io/openvez/), choose **Launch OpenVez Talk**. Use the address ending in `/openvez/talk/` to install the board. **Try it now** opens a separate preview. The [Pages build](../../docs/portal.md#publish-a-reviewed-revision) runs on one device. For pairing, use a trusted [session host](../session-host/README.md) instead.

- **Android with Chrome** — Open the browser menu, choose **Add to Home screen**, then **Install** if offered.
- **iPhone or iPad with Safari** — Open **Share**, choose **Add to Home Screen**, enable **Open as Web App** if shown, then select **Add**.

Launch **OpenVez Talk** from its icon while connected. Wait for the [offline notice](#reopen-offline) in the installed app. Close it, turn off the connection and tap the icon again. Check that the board opens with an empty turn. A home screen shortcut alone does not guarantee offline access.

## Reopen offline

1. Visit the production build over HTTPS or localhost with a connection. Wait for **The board is ready to use offline** below the choices.
2. Close the tab, disconnect and open the same address in the same browser profile. Switch languages and try another turn.
3. If the board says you may need a connection, revisit while connected. The browser may have cleared site data or blocked storage.

An update waits for tabs using the previous version to close. An incomplete download leaves the previous version available. Development builds omit the service worker. If WebAssembly fails to start, you can still point to phrases in either language.

## Play a message

Confirm a message, then choose **Play message**. Talk uses a matching voice only if the browser identifies it as local. **Stop audio**, changing the message or language, pausing and leaving the page all stop playback. If audio is unavailable, the message stays on screen.

## Remember display settings

On GitHub Pages, Talk starts with the portal’s language, text size, contrast and motion preferences when available. The downloaded version uses browser defaults. Saved Talk settings take precedence in either case. **Larger text** switches between regular and double size. An intermediate size inherited from the portal is preserved when you save.

Changes last for this visit unless you choose **Settings → Save on this device**. This saves language, text size, contrast and reduced motion separately from your cards. If storage is unavailable, you can still use the original board.

**Clear saved settings** restores the portal preferences when available, otherwise the browser language or Brazilian Portuguese if unsupported. It keeps the current message on screen. Reload to start an empty turn.

## Save and recover a personal board

1. Open **Settings → My cards**. Enter a label and a phrase in the language shown. Choose a symbol by tapping it or using the arrow keys.
2. Choose **Review card**. Check the picture and phrase. Only **Play message** requests a local voice. Choose **Keep editing**, **Save board** or **Cancel**.
3. Choose **Back to board** to resume the conversation. Personal cards appear below the quick replies when the current turn ends. They work offline and have no Send button.

Under **Saved cards**, choose **Edit**, **Duplicate** or **Delete card**. A duplicate starts with the original translations, symbol and picture. Review the copy before saving. Deletion requires confirmation. **Cancel** keeps the saved card.

Choose **Organize cards** to create or rename a category. To move a card, choose **Move**, select its destination and position, then choose **Review changes → Save board**. Empty categories stay in the editor.

To delete a category that has cards, first choose where to put them. They go after the cards already there, in their original order. Check the preview and confirm **Delete category**. **Organize cards → Undo deletion** restores the last deleted category or card until the next save or reset, even offline.

The first card or category sets the board language. Changing the interface language while editing keeps the draft in its original language. Anyone using this browser profile can read saved cards.

Reopen the same address in the same browser profile. Talk tries the latest save, then the previous valid copy, then the original board. Clearing site data can remove both copies.

If a save fails, the previous board stays intact. Free up space if needed and retry. If another tab saved first, copy your draft before choosing **Discard draft and reload board**.

To erase personal cards and the recovery copy, choose **Restore original board → Delete personal cards**. Display settings stay in place.

Saving or restoring a board leaves the current message intact, even during a pause. When you correct or clear the message, focus follows the card to its new position. If the card is gone, focus moves to **No**. You still choose whether to select it.

### Add a picture

Select **Choose a picture** below the symbols. Pick a still JPEG or PNG from your device (up to 8 MiB, 16 megapixels and 8192 pixels per side). Review the card and save. The label stays visible. If the picture cannot load, the card shows its symbol.

Talk saves a smaller copy in this browser. Anyone using the same profile can see it. Talk never uploads the picture or sends it to a paired device.

To change it, choose **Edit → Replace picture** or **Remove picture**. After saving a removal, **Organize cards → Undo deletion** can restore the picture until you save again. Restoring the original board clears both copies.

## Check keyboard and screen reader access

Use Tab and Shift+Tab to move, and Enter or Space to activate a button. Try this in both languages with message audio off.

1. Choose **Drink water**. Focus moves to the preview. Listen for the sentence once.
2. Tab to **Confirm message**, then Shift+Tab to **More time**. Activate it and resume. Focus should return to **Confirm message** with the draft still unconfirmed.
3. Confirm the message. Tab to **That’s not it** and activate it. Focus should return to **Drink water** with the choice cleared.

The message heading announces itself on focus. A polite status update covers changes while focus is on a control.

If the original button disappears or becomes disabled during a pause, focus returns to the message heading. To try this, focus **Send** and pause. Disconnect the other device, then resume. Listen for the sentence once and press Tab to reach **That’s not it**.

## Check on a phone

Use TalkBack or VoiceOver with message playback off. Test both English and Brazilian Portuguese. Wait for [offline readiness](#reopen-offline), close the tab, disconnect and reopen the same address. Turn on **Larger text**.

1. Explore by touch. Activate **Drink water**, then **More time**. Check that each heading is announced once.
2. Activate **Pick up where I left off**. The draft should still need confirmation. Check whether the reader returns to the preview or, if you focused **Confirm message** before pausing, to that button.
3. Confirm, then activate **That’s not it**. Listen for the cleared choice and check that focus returns to **Drink water**.

Open **Settings** on the same tab, even offline. Copy the short commit ID beside **Talk build**. If the build is unknown, record that. Only release builds from a clean Git checkout show a commit ID.

Add the results to [the test record](https://github.com/cristiano-andrade/openvez/issues/15). Use only the example phrases. Leave out names, device identifiers and pairing codes.

```text
Talk build, phone model and OS version
Browser and version
TalkBack or VoiceOver and version
Offline reopening and larger text
English — focus after Resume and correction, missing or repeated announcements
Brazilian Portuguese — focus after Resume and correction, missing or repeated announcements
```

## Run the browser checks

Build the app first. Use Node.js 22 or newer and Chrome. For Chromium, set `CHROME_BIN` to its executable path. The test reads `apps/web/dist` directly.

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" --ignore-scripts --no-save --no-package-lock playwright-core@1.62.1
NODE_PATH="$tools_dir/node_modules" node scripts/check-controls.cjs
NODE_PATH="$tools_dir/node_modules" node scripts/check-offline.cjs
cargo build -p openvez-session-host --locked
NODE_PATH="$tools_dir/node_modules" node scripts/check-pair.cjs
```

The [test](../../scripts/check-controls.cjs) compares the board with the [Rust examples](../../docs/architecture/examples/transitions.json) after disconnecting the network. It checks focus and names in Chrome’s accessibility tree, including one- and two-column layouts. It also covers contrast, target sizes, forced colors, reduced motion, 200% text, system fonts and a blocked WebAssembly download.

The same command [checks display settings](../../scripts/check-preferences.cjs) and [simulates speech](../../scripts/check-speech.cjs). The [board revision tests](../../scripts/check-revisions.cjs) run with the offline test and cover conflicting tabs, interrupted writes, unavailable storage, quota errors and damaged data.

The [picture tests](../../scripts/check-pictures.cjs) use synthetic photos to check orientation, metadata removal, cancellation and recovery offline.

The [offline test](../../scripts/check-offline.cjs) installs Talk in a temporary Chromium profile, launches it with the server disconnected, decodes the home screen icons offline and tests recovery after an incomplete update or cache eviction. The [category checks](../../scripts/check-categories.cjs) cover reordering and undo after an offline reload at 200% text size. The [session checks](../../scripts/check-session.cjs) inspect requests, console output, storage and browser history during keyboard and simulated touch input.

The [two-client test](../../scripts/check-pair.cjs) starts the Rust host on loopback. It reads the generated QR through a simulated camera, retries with a manual code, and checks what each browser sends, displays and retains.

## Assets

Load [tokens.css](../../docs/brand/tokens.css) before `controls.css`. It supplies the palette, focus ring and local [Nunito](../../docs/brand/fonts/LICENSE-Nunito.txt) and [DM Sans](../../docs/brand/fonts/LICENSE-DMSans.txt) fonts under the SIL Open Font License. The [OpenVez artwork](../../README.md#license) retains its separate terms.

To refresh the checked-in icons, run this from the repository root with Inkscape 1.4. The 76-unit mark has 19 units of clear space on each side. Leave the corners square so the device can apply its own mask.

```sh
for size in 180 192 512; do
  inkscape docs/brand/assets/mark.svg --export-area=-19:-19:95:95 \
    --export-width="$size" --export-background=white --export-background-opacity=1 \
    --export-png-color-mode=RGB_8 --export-filename="apps/web/icons/talk-$size.png"
done
```
