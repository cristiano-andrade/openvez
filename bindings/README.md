# Check the SDKs

Run these commands from the repository root on x86-64 Linux with glibc and GNU diff. A normal Rust build needs no SDK generators.

For one client, follow its setup guide and replace `--all` with its name. For all six, set up [UniFFI](uniffi/README.md#run-the-examples-on-linux), the [browser](wasm/README.md#test-the-package) and the [HTTP client](http/README.md#test-the-package). Fetch Rust dependencies with `cargo fetch --locked` before going offline.

```sh
cargo xtask sdk generate --all
cargo xtask sdk test --all
cargo xtask sdk package --all
```

Each command works on its own. Output goes under `target/sdk/<name>/` or the equivalent in `CARGO_TARGET_DIR`.

| Command    | What it checks                                                              | Output                                                                                                |
| ---------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `generate` | Run the pinned generator twice in empty directories and compare every file. | Refresh `generated/` after both runs agree.                                                           |
| `test`     | Install a fresh package and run its consumer in isolation.                  | Report each client’s platform, support level and result. Temporary installations are removed on exit. |
| `package`  | Assemble a clean local package.                                             | Replace `package/` for that client. Nothing is published.                                             |

Both `test` and `package` repeat the generation check and reject differences from a saved `generated/` directory. Review the source change and run `cargo xtask sdk generate python` to refresh Python, for example. Never patch generated files.

## Targets

The [versioned manifest](targets.json) supplies the generator versions and [CI matrix](../.github/workflows/ci.yml). A missing or mismatched generator fails its target. With `--all`, the other clients still run and any failure makes the command exit unsuccessfully.

| Name                             | Local package                                                | Test client                                                          |
| -------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------- |
| `swift`                          | Module, FFI headers and shared libraries                     | [Swift](../examples/swift/main.swift)                                |
| `kotlin`                         | JVM JAR and Rust library, requires JNA                       | [Kotlin on Java 21](../examples/kotlin/Main.kt)                      |
| `python`                         | Importable `openvez_talk` directory with Rust library        | [CPython in a fresh virtual environment](../examples/python/main.py) |
| `ruby` (experimental)            | Ruby file and Rust library, requires FFI                     | [MRI with isolated gems](../examples/ruby/main.rb)                   |
| `javascript`                     | npm archive with ES module, Wasm and TypeScript declarations | [Chrome](../examples/javascript/main.js)                             |
| `http-typescript` (experimental) | npm archive for the optional board API                       | [Node.js](../examples/http-typescript/main.ts)                       |

The five local Talk clients replay four [conversations](../docs/architecture/examples/transitions.json) with 22 steps. CI checks that each rejects a deliberately incorrect state. To use another fixture, run `cargo xtask sdk test python --traces /path/to/copy.json`.

The HTTP client checks layout updates against a disposable service. Its `generate` command also refreshes the [versioned contract](../contracts/http/v1/openapi.json).

These results cover Linux. iOS, macOS, Android and Kotlin/Native remain unverified. The [Rust reference tests](../products/talk/tests/transitions.rs) run separately with `cargo test -p openvez-talk --locked`.
