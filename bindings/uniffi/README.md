# Talk through UniFFI

[Swift](../../examples/swift/main.swift), [Kotlin/JVM](../../examples/kotlin/Main.kt), [Python](../../examples/python/main.py) and [experimental Ruby](../../examples/ruby/main.rb) call the same [Rust session](../../products/talk/src/transition.rs) through [UniFFI](src/lib.rs). The board and both translations travel with the library. No account or service is needed.

## Run the examples on Linux

Use x86-64 Linux, [rustup](https://rustup.rs/) and a native linker. From the repository root, install the generator and fetch the Rust dependencies once.

```sh
cargo install uniffi --version 0.33.0 --locked --features cli --bin uniffi-bindgen --debug
cargo fetch --locked
```

| Client              | Tested locally on Debian 13 with Rust 1.101.0               | Run offline                       |
| ------------------- | ----------------------------------------------------------- | --------------------------------- |
| Swift               | Swift 6.1.3, `OpenVezTalk` module and shared library        | `bindings/uniffi/check.sh swift`  |
| Kotlin/JVM          | Kotlin 2.2.21, OpenJDK 21, JNA 5.17.0 and `OpenVezTalk.jar` | `bindings/uniffi/check.sh kotlin` |
| Python              | CPython 3.12.14 and 3.13.5 with `venv`                      | `bindings/uniffi/check.sh python` |
| Ruby (experimental) | MRI 3.3.8 and FFI 1.17.4                                    | `bindings/uniffi/check.sh ruby`   |

For Swift, put `swiftc` on your path. For Kotlin, install Java 21, curl and unzip, then run [`bindings/uniffi/fetch-kotlin.sh`](fetch-kotlin.sh) once while online. It verifies the compiler and JARs. Only the example uses Gson to read test data.

[Each check](check.sh) runs [the SDK task](../README.md) for one language. It builds a local package from `libopenvez_uniffi.so` and tests a separate client in a temporary directory. Expect four [conversations](../../docs/architecture/examples/transitions.json), 22 steps and session checks.

These checks cover Linux. iOS, macOS, Android and Kotlin/Native packages remain unverified.

## Python

The [Python check](../../examples/python/main.py) imports `openvez_talk` in a fresh virtual environment with Python's isolated mode. To keep the environment for your own scripts, supply a new directory and open the interpreter.

```sh
bindings/uniffi/check.sh python target/talk-venv
target/talk-venv/bin/python -I
```

```python
from openvez_talk import Action, Talk

session = Talk().start_session()
session.dispatch(Action.SELECT(id="water"))
session.dispatch(Action.SELECT(id="more_time"))
resumed = session.dispatch(Action.RESUME())
assert resumed.state.phase.id == "water"
```

Keep the generated `openvez_talk/__init__.py` next to `libopenvez_uniffi.so`. The package is specific to the platform that built the library.

## Experimental Ruby

With RubyGems and curl installed, run [`bindings/uniffi/fetch-ruby.sh`](fetch-ruby.sh) once online, then run `bindings/uniffi/check.sh ruby` offline. The check installs the verified FFI gem in a temporary gem directory. Ruby finds the generated file via `-I` and the shared library via `LD_LIBRARY_PATH`.

The [Ruby experiment](../../examples/ruby/main.rb) passed all 22 steps, including typed errors and pause recovery. The prebuilt gem targets x86-64 Linux with glibc. Other platforms, Ruby implementations and distribution as a gem remain unverified.

## Use a session

1. Create `Talk` and call `board` with `"pt-BR"`, `"en"` or the default (`nil` in Swift and Ruby, `null` in Kotlin, `None` in Python). Cards and quick replies carry a stable ID, label and sentence.
2. Call `startSession()` per conversation. Dispatch a selection with `try session.dispatch(action: .select(id: card.id))` in Swift or `session.dispatch(Action.Select(card.id))` in Kotlin.
3. Render the returned state. During a pause, the phase holds the selection to resume. Only Play can return a `localSpeechId`. Speak the matching sentence once using a local voice if available. Reading `state()` never requests speech.

Reset clears one turn, including a paused selection. Sessions retain the validated board even after the original handle is released. Swift releases handles through ARC. In Kotlin, wrap both handles in `use { ... }` or call `close()`. Discard state copies on exit and keep choices out of logs and storage.

Python and Ruby use `start_session` and `local_speech_id`. Their generated objects release handles when collected. Reset before passing a device to another person.

## Handle errors

Match the Swift `TalkError` case or Kotlin `TalkException` subclass. For an invalid ID, catch `TalkError.InvalidId` in Python or rescue `OpenvezUniffi::TalkError::InvalidId` in Ruby. The first three errors leave the session unchanged and request no speech.

| Case                 | Code                  | Recovery                                                                                       |
| -------------------- | --------------------- | ---------------------------------------------------------------------------------------------- |
| `InvalidId`          | `invalid_id`          | Use a nonblank ID without surrounding whitespace.                                              |
| `UnknownMessage`     | `unknown_message`     | Choose an ID from the current board.                                                           |
| `InvalidTransition`  | `invalid_transition`  | Read the state and offer a [valid action](../../docs/architecture/README.md#session-contract). |
| `InvalidContent`     | `invalid_content`     | Check the bundled board and catalogs.                                                          |
| `SessionUnavailable` | `session_unavailable` | Release the affected handle and start a fresh turn.                                            |
