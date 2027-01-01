# OpenVez Talk for JavaScript

Use the [Rust session](../../products/talk/src/transition.rs) in a browser without a server API. The [example](../../examples/javascript/main.js) confirms a synthetic choice and returns the translated sentence. The [Leptos app](../../apps/web/) uses Rust directly.

## Build the package

From the repository root, use rustup, Node.js 22 or newer and npm.

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.132 --locked
cargo fetch --locked
bindings/wasm/build.sh
```

The last command runs offline. Install the local archive in your app with `npm install /path/to/openvez/bindings/wasm/pkg/openvez-talk-0.1.0.tgz`. The package is private and has no npm runtime dependencies.

## Load a board

Serve `openvez_talk.js` and `openvez_talk_bg.wasm` together from your app. Use the MIME type `application/wasm` for the binary. With plain browser modules, copy both files into `./sdk/` and add this before your module script.

```html
<script type="importmap">
  {"imports":{"@openvez/talk":"./sdk/openvez_talk.js"}}
</script>
```

```js
import init, { Talk } from '@openvez/talk';

await init();
const talk = new Talk();
const session = talk.startSession();
try {
  const board = talk.board('en');
  const preview = session.dispatch({ event: 'select', id: 'water' });
  // In your app, wait for the person to confirm.
  const confirmed = session.dispatch({ event: 'confirm' });
} finally {
  session.free();
  talk.free();
}
```

Call `init()` once before creating a board. It loads Wasm relative to the module. If a bundler moves the asset, use `await init({ module_or_path: localWasmUrl })`. A missing or invalid asset rejects the promise. Handle that as a local setup error. Keep both files available locally for offline startup.

## Handle a turn

- `board()` defaults to Brazilian Portuguese. Cards and quick replies share IDs across languages. Read `session.state()` for the phase, pause flag and selected ID when present.
- `dispatch` returns a new snapshot. Only explicit `{ event: 'play' }` can return an `effect` with `kind: 'request_local_speech'`. Use its `id` to find the text in `cards` or `quickReplies`. The host can play it once with a matching local voice. Keep the text visible if audio is unavailable.
- Catch rejected actions by `error.code`. Malformed input gives `invalid_action` or `invalid_id`. Rust rejects unknown choices with `unknown_message` and unavailable actions with `invalid_transition`. These leave the turn unchanged. Treat `invalid_content` and `conversion_failed` as setup or binding failures.
- Stop playback on a turn or language change. Use `reset` to clear a turn. Call `free()` once per session and Talk instance on exit. Snapshots are ordinary JavaScript objects. Keep them out of logs and storage.

See `bindings/wasm/pkg/openvez_talk.d.ts` for all actions and return types. wasm-bindgen generates the module and class declarations. Tsify derives the object types from the Rust bindings.

## Test the package

With Chrome installed, run these commands from the repository root after the build setup. Set `CHROME_BIN` to use a local Chromium executable.

```sh
npm install --prefix target/js-tools --ignore-scripts --no-save --no-package-lock playwright-core@1.62.1 typescript@5.9.3
export NODE_PATH="$PWD/target/js-tools/node_modules"
export PATH="$NODE_PATH/.bin:$PATH"
bindings/wasm/check.sh
```

The check runs [`cargo xtask sdk test javascript`](../README.md). It installs the archive in an empty directory, type-checks the example and runs the [shared conversations](../../docs/architecture/examples/transitions.json) offline. It also checks isolated sessions, rejected input and failed Wasm loads. The browser may request each local file once. Any additional request fails the test.
