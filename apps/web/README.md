# OpenVez Talk for the web

My Turn runs in the browser. [Leptos](src/main.rs) displays the board and [sends events](src/board.rs) to the same [Rust conversation](../../products/talk/src/transition.rs) used in the native tests. Choices stay in memory and clear when you leave.

## Run locally

Install [rustup](https://rustup.rs/), [Trunk 0.22.3](https://github.com/trunk-rs/trunk/releases/tag/v0.22.3) and Node.js 22 or newer. Run these commands from the repository root. The first build downloads dependencies, wasm-bindgen and wasm-opt.

```sh
rustup target add wasm32-unknown-unknown
(cd apps/web && trunk build --release)
python3 -m http.server 3001 --bind 127.0.0.1 --directory apps/web/dist
```

Open [localhost:3001](http://127.0.0.1:3001/). Select English, then **Listen to music** and **That’s not it**. Choose **Drink water**, ask for **More time** and switch to Portuguese. Resume and confirm. The board should display “Quero beber água.”

For [two devices](../session-host/README.md), run the session host in place of the static server. You can keep using the board if the connection drops.

## Reopen offline

1. Visit the production build over HTTPS or localhost with a connection. Wait for **The board is ready to use offline** below the choices.
2. Close the tab, disconnect and open the same address in the same browser profile. Switch languages and try another turn.
3. If the board says you may need a connection, revisit while connected. The browser may have cleared site data or blocked storage.

An update waits for tabs using the previous version to close. An incomplete download leaves the previous version available. Development builds omit the service worker. If WebAssembly fails to start, you can still point to phrases in either language.

## Play a message

Confirm a message, then choose **Play message**. Talk uses a matching voice only if the browser identifies it as local. **Stop audio**, changing the message or language, pausing and leaving the page all stop playback. If audio is unavailable, the message stays on screen.

## Remember display settings

Changes last for this visit unless you choose **Settings → Save on this device**. Talk saves only language, text size, contrast and reduced motion in this browser. If storage is unavailable, you can still use the board.

**Clear saved settings** restores the browser language or, if unsupported, Brazilian Portuguese. It keeps the current message on screen. Reload to start an empty turn.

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

The same command [checks IndexedDB](../../scripts/check-preferences.cjs) before and after a turn, reload and reset. It also [simulates speech](../../scripts/check-speech.cjs) to check cancellation, missing voices and playback errors.

The [offline test](../../scripts/check-offline.cjs) starts a loopback server. It checks a fresh install, a cold start without a connection, a missing update file and recovery after cache eviction. The [session checks](../../scripts/check-session.cjs) inspect requests, console output, storage and browser history during keyboard and simulated touch input.

The [two-client test](../../scripts/check-pair.cjs) starts the Rust host on loopback. It reads the generated QR through a simulated camera, retries with a manual code, and checks what each browser sends, displays and retains.

## Assets

Load [tokens.css](../../docs/brand/tokens.css) before `controls.css`. It supplies the palette, focus ring and local [Nunito](../../docs/brand/fonts/LICENSE-Nunito.txt) and [DM Sans](../../docs/brand/fonts/LICENSE-DMSans.txt) fonts under the SIL Open Font License. The [OpenVez artwork](../../README.md#license) retains its separate terms.
