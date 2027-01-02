# SDKs and board sharing

## Use Talk from Rust

The [example](../../examples/rust/src/main.rs) depends on [two local crates](../../examples/rust/Cargo.toml). From the repository root, fetch the build dependencies once, then run offline.

```sh
cargo fetch --manifest-path examples/rust/Cargo.toml --locked
cargo run --manifest-path examples/rust/Cargo.toml --frozen
```

Expect `Local Talk checks passed (pt-BR, en).` The example checks both translations without playing audio.

1. `MyTurn::load()?` validates the [board](examples/board.json) and both catalogs. Use `talk.cards()` and `talk.board().quick_replies()` for the available choices.
2. Call `talk.start_session()` for each conversation. Sessions share the board and keep separate choices in memory.
3. Send one [event](README.md#session-contract) at a time with `session.dispatch(event)`. Read the phase and pause flag from `session.state()`.

| Outcome                  | Host action                                                                                                                                                                 |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Silent`                 | Render the current state. Confirmation is silent.                                                                                                                           |
| `Rejected(error)`        | Keep the current state. Use `error.code()` to distinguish `unknown_message` from `invalid_transition`.                                                                      |
| `RequestLocalSpeech(id)` | On explicit Play, look up `talk.catalog(Some(locale)).message(&id)`. Speak its text once with a matching local voice if available. Keep the text visible if playback fails. |

For IDs supplied as strings, handle `MessageId::new` errors before dispatch. Stop audio on a turn or language change. Send `Event::Reset` to clear a turn, including a paused one. Drop the session on exit and keep choices out of logs and storage.

## Other local clients

The [Talk web app](../../apps/web/src/board.rs) calls Rust directly. The [SDK checks](../../bindings/README.md) run the same conversations through installed UniFFI and WebAssembly packages.

| Client                                                    | Integration                                                                                                |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Swift and Kotlin/JVM                                      | Tested on x86-64 Linux. Mobile builds remain unverified.                                                   |
| [JavaScript](../../bindings/wasm/README.md)               | Local ES module and Wasm asset with generated TypeScript declarations. Tested in Chromium on x86-64 Linux. |
| [Python](../../bindings/uniffi/README.md#python)          | Local package tested in a clean virtual environment on x86-64 Linux.                                       |
| [Ruby](../../bindings/uniffi/README.md#experimental-ruby) | Experimental. Tested with MRI 3.3.8 and FFI 1.17.4 on x86-64 Linux.                                        |

Keep platform handles and lifetimes out of the public API. Map failures to stable codes such as `unknown_message`. Prevent panics from crossing language boundaries. Test each installed package against the [same traces](examples/transitions.json), including invalid input and isolated concurrent sessions.

## Optional HTTP API

The [self-hosted service](../../apps/board-api/README.md) shares only the order of known cards. [ADR 0003](decisions/0003-board-sharing.md) covers access, consent and recovery. A private network alone grants no access.

1. Authorize every request for the board and workspace.
2. `GET /v1/boards/{board_id}` returns a validated board and a strong `ETag`.
3. `PUT` requires `If-Match`. Check and update the revision in one transaction.
4. On `412 Precondition Failed`, keep the local board and let the person compare revisions before retrying.

The service uses Axum, Tokio and PostgreSQL. The [OpenAPI contract](../../contracts/http/v1/openapi.json) generates an experimental [TypeScript client for Node.js](../../bindings/http/README.md). Its [example](../../examples/http-typescript/main.ts) asks separately before comparing and replacing.

## Releases

Pin tools, generate twice and compare the results. Test installed packages on every supported platform. Track board, SDK and API versions separately. Document breaking changes and migrations. Publishing requires a separate release workflow.

[Local SDK milestone](https://github.com/cristiano-andrade/openvez/milestone/3) · [Self-hosted API milestone](https://github.com/cristiano-andrade/openvez/milestone/4)
