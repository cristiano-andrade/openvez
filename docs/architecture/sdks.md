# SDKs and board sharing

These interfaces are planned. The [Talk web app](../../apps/web/src/board.rs) calls Rust directly.

## Local clients

A client starts a session with a valid board, sends one event at a time and receives the new state and any requested effect. The host renders text and handles speech. Sessions share no choices and make no HTTP calls.

| Client | Integration |
| --- | --- |
| Rust | Cargo packages for core and Talk |
| JavaScript | WebAssembly with wasm-bindgen |
| Swift, Kotlin and Python | Native libraries with UniFFI |
| Ruby | Experimental, pending a working consumer |

Keep platform handles and lifetimes out of the public API. Map failures to stable codes such as `unknown_message`. Prevent panics from crossing language boundaries. Test each installed package against the [same traces](examples/transitions.json), including invalid input and isolated concurrent sessions.

## Optional HTTP API

The proposed self-hosted service shares board configuration only. Before implementation, define ownership, access, revocation, deletion and recovery. A private network alone grants no access.

1. Authorize every request for the board and workspace.
2. `GET /v1/boards/{board_id}` returns a validated board and a strong `ETag`.
3. `PUT` requires `If-Match`. Check and update the revision in one transaction.
4. On `412 Precondition Failed`, keep the local board and let the person compare revisions before retrying.

The proposed stack is Axum, Tokio and PostgreSQL. Export the versioned OpenAPI contract with utoipa. Start with one generated client and test denied access and concurrent writes.

## Releases

Pin tools, generate twice and compare the results. Test installed packages on every supported platform. Track board, SDK and API versions separately. Document breaking changes and migrations. Publishing requires a separate release workflow.

[Local SDK milestone](https://github.com/cristiano-andrade/openvez/milestone/3) · [Self-hosted API milestone](https://github.com/cristiano-andrade/openvez/milestone/4)
