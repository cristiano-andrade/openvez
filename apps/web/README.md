# OpenVez Talk for the web

My Turn runs in the browser. [Leptos](src/main.rs) displays the board and [sends events](src/board.rs) to the same [Rust conversation](../../products/talk/src/transition.rs) used in the native tests. Choices stay in memory and clear when you leave.

## Run locally

Install [rustup](https://rustup.rs/) and [Trunk 0.22.3](https://github.com/trunk-rs/trunk/releases/tag/v0.22.3). Run these commands from the repository root. The first build downloads dependencies and the matching wasm-bindgen CLI.

```sh
rustup target add wasm32-unknown-unknown
(cd apps/web && trunk build)
python3 -m http.server 3001 --bind 127.0.0.1 --directory apps/web/dist
```

Open [localhost:3001](http://127.0.0.1:3001/). Select English, then **Listen to music** and **That’s not it**. Choose **Drink water**, ask for **More time** and switch to Portuguese. Resume and confirm. The board should display “Quero beber água.”

The loaded board works without a connection. [Offline reopening](https://github.com/cristiano-andrade/openvez/issues/13) and [local speech](https://github.com/cristiano-andrade/openvez/issues/14) are planned. If WebAssembly fails to start, you can still point to phrases in either language.

## Remember display settings

Changes last for this visit unless you choose **Settings → Save on this device**. Talk saves only language, text size, contrast and reduced motion in this browser. If storage is unavailable, you can still use the board.

**Clear saved settings** restores the browser language or, if unsupported, Brazilian Portuguese. It keeps the current message on screen. Reload to start an empty turn.

## Check keyboard and screen reader access

Use Tab and Shift+Tab to move, and Enter or Space to activate a button. Try this in both languages with message audio off.

1. Choose **Drink water**. Focus moves to the preview. Listen for the sentence once.
2. Tab to **Confirm message**, then Shift+Tab to **More time**. Activate it and resume. Focus should return to **Confirm message** with the draft still unconfirmed.
3. Confirm the message. Tab to **That’s not it** and activate it. Focus should return to **Drink water** with the choice cleared.

The message heading announces itself on focus. A polite status update covers changes while focus is on a control.

## Run the browser checks

Build the app first. Use Node.js 22 or newer and Chrome. For Chromium, set `CHROME_BIN` to its executable path. The test reads `apps/web/dist` directly.

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" --ignore-scripts --no-save --no-package-lock playwright-core@1.62.1
NODE_PATH="$tools_dir/node_modules" node scripts/check-controls.cjs
```

The [test](../../scripts/check-controls.cjs) compares the board with the [Rust examples](../../docs/architecture/examples/transitions.json) after disconnecting the network. It checks focus and names in Chrome’s accessibility tree, including one- and two-column layouts. It also covers contrast, target sizes, forced colors, reduced motion, 200% text, system fonts and a blocked WebAssembly download.

The same command [checks IndexedDB](../../scripts/check-preferences.cjs) before and after a turn, reload and reset. It also tries malformed records, blocked storage and aborted transactions.

## Assets

Load [tokens.css](../../docs/brand/tokens.css) before `controls.css`. It supplies the palette, focus ring and local [Nunito](../../docs/brand/fonts/LICENSE-Nunito.txt) and [DM Sans](../../docs/brand/fonts/LICENSE-DMSans.txt) fonts under the SIL Open Font License. The [OpenVez artwork](../../README.md#license) retains its separate terms.
