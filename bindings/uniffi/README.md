# Talk from Swift and Kotlin

[Swift](../../examples/swift/main.swift) and [Kotlin/JVM](../../examples/kotlin/Main.kt) call the same [Rust session](../../products/talk/src/transition.rs) through [UniFFI](src/lib.rs). The board and both translations travel with the library. No account or service is needed.

## Run the examples on Linux

Use x86-64 Linux, [rustup](https://rustup.rs/) and a native linker. From the repository root, install the generator and fetch the Rust dependencies once.

```sh
cargo install uniffi --version 0.33.0 --locked --features cli --bin uniffi-bindgen --debug
cargo fetch --locked
```

| Client | Tested locally on Debian 13 with Rust 1.101.0 | Run offline |
| --- | --- | --- |
| Swift | Swift 6.1.3, `OpenVezTalk` module and shared library | `bindings/uniffi/check.sh swift` |
| Kotlin/JVM | Kotlin 2.2.21, OpenJDK 21, JNA 5.17.0 and `OpenVezTalk.jar` | `bindings/uniffi/check.sh kotlin` |

For Swift, put `swiftc` on your path. For Kotlin, install Java 21, curl and unzip, then run [`bindings/uniffi/fetch-kotlin.sh`](fetch-kotlin.sh) once while online. It verifies the compiler and JARs. Only the example uses Gson to read test data.

[Each check](check.sh) generates bindings from `libopenvez_uniffi.so`, installs them in a temporary directory and compiles a separate client against that installation. Expect four [conversations](../../docs/architecture/examples/transitions.json), 22 steps and session checks. The temporary installation is removed on exit. Regenerate the bindings whenever the Rust library changes.

These checks cover Linux. iOS, macOS, Android and Kotlin/Native packages remain unverified.

## Use a session

1. Create `Talk` and call `board` with `"pt-BR"`, `"en"` or the default (`nil` in Swift, `null` in Kotlin). Cards and quick replies carry a stable ID, label and sentence.
2. Call `startSession()` per conversation. Dispatch a selection with `try session.dispatch(action: .select(id: card.id))` in Swift or `session.dispatch(Action.Select(card.id))` in Kotlin.
3. Render the returned state. During a pause, the phase holds the selection to resume. Only Play can return a `localSpeechId`. Speak the matching sentence once using a local voice if available. Reading `state()` never requests speech.

Reset clears one turn, including a paused selection. Sessions retain the validated board even after the original handle is released. Swift releases handles through ARC. In Kotlin, wrap both handles in `use { ... }` or call `close()`. Discard state copies on exit and keep choices out of logs and storage.

## Handle errors

Match the Swift `TalkError` case or Kotlin `TalkException` subclass. The first three errors leave the session unchanged and request no speech.

| Case | Code | Recovery |
| --- | --- | --- |
| `InvalidId` | `invalid_id` | Use a nonblank ID without surrounding whitespace. |
| `UnknownMessage` | `unknown_message` | Choose an ID from the current board. |
| `InvalidTransition` | `invalid_transition` | Read the state and offer a [valid action](../../docs/architecture/README.md#session-contract). |
| `InvalidContent` | `invalid_content` | Check the bundled board and catalogs. |
| `SessionUnavailable` | `session_unavailable` | Release the affected handle and start a fresh turn. |
