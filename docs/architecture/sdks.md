# SDKs for local and remote use

[Architecture](README.md) · [Example board](examples/board.json) · [Conversation traces](examples/transitions.json)

**Design status** — No package or generation command is released. The first Talk PWA calls Rust directly. Build independent SDKs only when another application needs them.

A mobile app that helps someone select a message offline needs the **local SDK**. A tool that edits a board on a self-hosted installation needs an **HTTP client**. An app can use both, but the HTTP client never needs a conversation history.

## Local SDK

Keep the public interface small. A host opens a session with a validated board, dispatches an event and receives a snapshot and an optional effect. It resolves the localized text and handles speech, rendering and storage. Dropping the session clears its transient state. Never expose Rust lifetimes, database models, framework components or browser handles in the contract.

| Target | Source and build | First proof |
| --- | --- | --- |
| Rust | Cargo packages for `openvez-core` and Talk | Replay the shared traces in a clean consumer crate. |
| JavaScript | `bindings/wasm` with [wasm-bindgen](https://rustwasm.github.io/docs/wasm-bindgen/) | Import the generated JS and WASM together and run the traces with networking disabled. |
| Kotlin, Swift, Python | `bindings/uniffi` with [UniFFI](https://mozilla.github.io/uniffi-rs/latest/) records, enums and an owned session object | Build a library per supported platform and run an installed sample for each binding. |
| Ruby | Same UniFFI interface, experimental | Test feature support and packaging separately. Keep this target experimental until it passes the same suite. |

Use typed errors with stable identifiers such as `unknown_message`. Convert adapter values at the boundary. Never unwind through a foreign call. Give each session a single event order and ensure two simultaneous sessions cannot read each other's state. A Play effect requests local speech from the host. Offline SDKs make no HTTP calls.

Start with one native binding and one clean installation test. A generated wrapper alone is insufficient. Each supported release must include the matching native binary or a documented, tested build from source for each advertised target architecture.

## HTTP clients

After the optional server exists, annotate its versioned DTOs and routes with [utoipa](https://docs.rs/utoipa/latest/utoipa/). Export a reproducible OpenAPI document to `contracts/http/v1/openapi.json`. Review each change alongside the server. Generate clients from that single document with a pinned [OpenAPI Generator](https://openapi-generator.tech/docs/generators/) version. Generated clients contain transport code only.

| Proposed operation ID | Request | Client behavior |
| --- | --- | --- |
| `getBoard` | `GET /v1/boards/{board_id}` | Expose the board and its ETag to the caller. |
| `replaceBoard` | `PUT /v1/boards/{board_id}` with `If-Match` | On a stale revision, surface the conflict. Never retry an overwrite automatically. |

Describe response headers, authorization, stable error bodies and conflict status codes in the contract. Require a base URL and credentials from the caller. Avoid implicit production URLs and sensitive logging. Test the API with synthetic boards and isolated storage.

Candidate generator IDs are `python`, `java`, `kotlin`, `swift6`, `javascript`, `csharp`, `dart` and `go`. Start with one client. Verify each target can read the ETag and send a conditional update, including the conflict path. If necessary, put a small handwritten wrapper beside the generated files. Keep generated files reproducible.

## Generation and release

The proposed developer entry point is a Cargo alias backed by an `xtask` workspace member. These commands describe the intended interface for the future tool.

```sh
cargo xtask sdk generate --all
cargo xtask sdk test --all
cargo xtask sdk package --all
```

1. **Generate.** Read a versioned target manifest with tool versions, generator IDs, platform triples, package versions and support status. Resolve pinned tools, export contracts and generate into a clean staging directory. Only enabled targets participate in `--all`. Report exclusions and fail if any enabled tool is missing.
2. **Compare.** Check for incompatible changes to exported Rust types, foreign interfaces and HTTP contracts separately. Rebuild twice and compare normalized outputs. Never fix generated code by hand.
3. **Test.** Compile the packages on the appropriate platform runners. Replay the [local traces](examples/transitions.json) in the local bindings. Exercise successful reads and writes, denied access, stale revisions and network failure against a disposable server for HTTP clients.
4. **Package.** Install each staged artifact in a clean example project and run the smoke tests. Record the Git revision, contract version, toolchain, target and artifact checksum. Do not print credentials.
5. **Release.** Use a separate, authorized release workflow for publication. Promote only tested artifacts, record the registry versions and document migration steps. Ordinary pull requests and `generate --all` never publish.

Track the board schema, SDK package versions and HTTP route versions separately. Renaming a localized label leaves a message ID intact. Removing an ID, narrowing a public type or changing the meaning of a transition requires a compatibility review and, when incompatible, a documented migration.
