# Check the Talk SDKs

Run these commands from the repository root on x86-64 Linux with glibc and GNU diff. A normal Rust build needs no SDK generators.

For a single client, follow its setup guide and replace `--all` with its name. For all five, complete both the [UniFFI setup](uniffi/README.md#run-the-examples-on-linux) and the [browser setup](wasm/README.md#test-the-package), including the Kotlin and Ruby downloads. Fetch Rust dependencies with `cargo fetch --locked` before going offline.

```sh
cargo xtask sdk generate --all
cargo xtask sdk test --all
cargo xtask sdk package --all
```

Each command works on its own. Output goes under `target/sdk/<name>/` or the equivalent in `CARGO_TARGET_DIR`.

| Command | What it checks | Output |
| --- | --- | --- |
| `generate` | Run the pinned generator twice in empty directories and compare every file. | Refresh `generated/` after both runs agree. |
| `test` | Assemble a fresh package, load it in an isolated client and compare each step with the [shared conversations](../docs/architecture/examples/transitions.json). | Report each client’s platform, support level and result. Temporary installations are removed on exit. |
| `package` | Assemble a clean local package. | Replace `package/` for that client. Nothing is published. |

Both `test` and `package` repeat the generation check and reject differences from a saved `generated/` directory. Review the source change and run `cargo xtask sdk generate python` to refresh Python, for example. Never patch generated files.

## Targets

The [versioned manifest](targets.json) supplies the generator versions and [CI matrix](../.github/workflows/ci.yml). A missing or mismatched generator fails its target. With `--all`, the other clients still run and any failure makes the command exit unsuccessfully.

| Name | Local package | Test client |
| --- | --- | --- |
| `swift` | Module, FFI headers and shared libraries | [Swift](../examples/swift/main.swift) |
| `kotlin` | JVM JAR and Rust library, requires JNA | [Kotlin on Java 21](../examples/kotlin/Main.kt) |
| `python` | Importable `openvez_talk` directory with Rust library | [CPython in a fresh virtual environment](../examples/python/main.py) |
| `ruby` (experimental) | Ruby file and Rust library, requires FFI | [MRI with isolated gems](../examples/ruby/main.rb) |
| `javascript` | npm archive with ES module, Wasm and TypeScript declarations | [Chrome](../examples/javascript/main.js) |

Only `test` runs the client. Expect four conversations and 22 steps per target. CI also checks that each client rejects a deliberately incorrect state. To replay a separate synthetic fixture, use `cargo xtask sdk test python --traces /path/to/copy.json`.

These results cover Linux. iOS, macOS, Android and Kotlin/Native remain unverified. The [Rust reference tests](../products/talk/tests/transitions.rs) run separately with `cargo test -p openvez-talk --locked`.
