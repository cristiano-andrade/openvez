# OpenVez Talk controls

The [preview](preview/) shows the [board controls](controls.css) with sample messages. It runs separately from the portal and keeps choices in memory. The [Leptos app](https://github.com/cristiano-andrade/openvez/issues/10) will handle complete turns.

From the repository root, start a local server.

```sh
python3 -m http.server 3001 --bind 127.0.0.1
```

Open [the preview](http://127.0.0.1:3001/apps/web/preview/) in a recent browser. Switch to English, then use Tab and Space to choose **No** and **More time**. Enlarge the text and switch to Portuguese. Resume the turn and check that the reply is still selected. Audio stays disabled so you can check the text-only view.

## Run the browser checks

Use Node.js 22 or newer and Chrome. For Chromium, set `CHROME_BIN` to its executable path. The test reads files from the checkout and needs no running server.

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" --ignore-scripts --no-save --no-package-lock playwright-core@1.62.1
NODE_PATH="$tools_dir/node_modules" node scripts/check-controls.cjs
```

The [test](../../scripts/check-controls.cjs) checks both languages with the keyboard, forced colors, reduced motion, 200% text and system fonts. It measures contrast and touch targets. Check screen reader announcements separately.

## Assets

Load [tokens.css](../../docs/brand/tokens.css) before `controls.css`. It supplies the palette, focus ring and local [Nunito](../../docs/brand/fonts/LICENSE-Nunito.txt) and [DM Sans](../../docs/brand/fonts/LICENSE-DMSans.txt) fonts under the SIL Open Font License. The [OpenVez artwork](../../README.md#license) retains its separate terms.
