# Run OpenVez Talk

Keep this folder together. The board runs from `site/` and uses no account. It includes English and Brazilian Portuguese.

## Try it on this computer

Open a terminal in the extracted folder and run this with Python 3.

```sh
python3 -m http.server 3001 --bind 127.0.0.1 --directory site
```

Visit [localhost:3001](http://localhost:3001/). Choose **Drink water**, then **Confirm message**. Wait for **The board is ready to use offline**. Close the tab, stop the server with Ctrl+C and reopen the same address in the same browser profile. The board should start with an empty turn.

## Host the board

Serve only the contents of `site/` over HTTPS at one address ending in a slash. Keep all subdirectories. Serve Wasm as `application/wasm`, JavaScript as `text/javascript`, PNG as `image/png` and the manifest as `application/manifest+json`. Allow revalidation of `sw.js` and `index.html`. Replace the entire site together when upgrading. Close old tabs to let an update activate.

Open **Settings** to compare the short build ID with the start of `REVISION`. This package contains no pairing relay. Connecting two devices requires the [optional session host](https://github.com/cristiano-andrade/openvez/tree/main/apps/session-host).

## Redistribution

Keep `LICENSE` and `licenses/` with the download. Apache-2.0 covers OpenVez software and documentation. The name, logos, mascot and illustrations are excluded. The included fonts use the SIL Open Font License. See `licenses/index.txt` for Rust dependencies.
