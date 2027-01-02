# Contributing to OpenVez

## Start with an issue

[Search open and closed issues](https://github.com/cristiano-andrade/openvez/issues?q=is%3Aissue), or [browse open good first issues](https://github.com/cristiano-andrade/openvez/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) to find a beginner-friendly task. If the problem is new, [report a bug](https://github.com/cristiano-andrade/openvez/issues/new?template=bug_report.yml) or [suggest a feature](https://github.com/cristiano-andrade/openvez/issues/new?template=feature_request.yml).

You can also contribute without writing code by checking a demo walkthrough and reporting unclear or incorrect steps.

Use fictional examples. Keep private conversations, photos, voice recordings, medical information and credentials out of public reports.

For [two-device sessions](docs/architecture/decisions/0002-local-first.md), check both roles. A preview, confirmation, pause or playback must produce no product event. Never include pairing codes or session tokens in a report.

## Make a change

1. [Fork OpenVez](https://github.com/cristiano-andrade/openvez/fork), clone your fork, and create a branch from the latest `main`.
2. Write code, docs, issues and pull requests in English. Keep portal text and messages in sync in English and Brazilian Portuguese.
3. Check the part you changed. Include a regression test for a bug when possible.

| Change                  | Where to start                                                  | What to check                                                                           |
| ----------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Documentation           | [README](README.md)                                             | Follow the steps and open the links.                                                    |
| Portal                  | [Run the demo](README.md#run-the-demo)                          | Follow the [portal checks](docs/portal.md) in both languages.                           |
| Talk web app            | [Build My Turn](apps/web/README.md#run-locally)                 | Run the [browser checks](apps/web/README.md#run-the-browser-checks) after rebuilding.   |
| Board messages          | [Example catalogs](docs/architecture/examples/)                 | Keep IDs stable. Run the Python checks below and `cargo test -p openvez-talk --locked`. |
| Board API               | [Local PostgreSQL setup](apps/board-api/README.md#test-locally) | Run `python3 apps/board-api/tests/postgres.py` for permissions and concurrent writes.   |
| Board recovery          | [Operator guide](apps/board-api/RECOVERY.md)                    | Restore a synthetic snapshot and check disconnected use.                                |
| HTTP contract or client | [Node.js setup](bindings/http/README.md#test-the-package)       | Review the OpenAPI diff and run `cargo xtask sdk test http-typescript`.                 |
| Rust                    | [Architecture](docs/architecture/README.md)                     | Run the Rust checks below.                                                              |
| Shared SDK changes      | [SDK checks](bindings/README.md)                                | Run `cargo xtask sdk test --all` or replace `--all` with a client name.                 |
| Native bindings         | [UniFFI examples](bindings/uniffi/README.md)                    | Run Swift, Kotlin, Python and experimental Ruby against the shared conversations.       |
| JavaScript bindings     | [Browser example](bindings/wasm/README.md#test-the-package)     | Run `bindings/wasm/check.sh` to test the installed package offline in Chrome.           |

### Formatting and lint

Enable [EditorConfig](.editorconfig) in your editor. Use UTF-8 without a BOM, LF line endings and a final newline. To check a branch from the repository root, fetch the latest main and run these commands with Node.js 22 or newer.

```sh
git diff --check origin/main...HEAD
git diff --check HEAD
node scripts/check-text.cjs
```

The first command checks committed changes. The second checks staged and unstaged edits. The text check scans tracked files, including documentation. Use escapes such as `\u200B` when illustrating invisible characters in source. Accents and standard emoji sequences are welcome.

Use the versions in [CI](.github/workflows/ci.yml). Replace `FILE` with the path you edited.

| Files                              | Format                          | Check                                       |
| ---------------------------------- | ------------------------------- | ------------------------------------------- |
| JS and TypeScript                  | `prettier --write FILE`         | `oxlint --deny-warnings FILE`               |
| HTML, CSS, Markdown, JSON and YAML | `prettier --write FILE`         | `prettier --check FILE`                     |
| Python                             | `ruff format FILE`              | `ruff check FILE`                           |
| Kotlin                             | `ktlint --format FILE`          | `ktlint FILE`                               |
| Swift                              | `swift format -i FILE`          | `swift format lint --strict FILE`           |
| Ruby                               | `rubocop -a --only Layout FILE` | `rubocop --only Layout,Lint FILE`           |
| Rust                               | `cargo fmt --all`               | [Rust quality checks](#rust-quality-checks) |

Run `editorconfig-checker` at the repository root to check whitespace across tracked files. Keep third-party licenses intact and regenerate the OpenAPI contract through the board API.

### Example data and roadmap

Run from the repository root with Python 3.9 or newer. Both checks run offline.

```sh
python3 docs/architecture/examples/validate.py
python3 docs/github/validate.py
```

### Rust quality checks

Install [rustup](https://rustup.rs/) and a native linker. Cargo uses the [pinned toolchain](rust-toolchain.toml). From a clean checkout, run the same checks as [CI](.github/workflows/ci.yml).

```sh
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --all-features --locked -- -D warnings
cargo build --workspace --locked
cargo test --workspace --all-features --locked
cargo test --workspace --doc --locked
```

The [Rust example](docs/architecture/sdks.md#use-talk-from-rust) has its own Cargo workspace. Check it separately when changing core or Talk.

```sh
cargo fmt --manifest-path examples/rust/Cargo.toml -- --check
cargo fetch --manifest-path examples/rust/Cargo.toml --locked
cargo clippy --manifest-path examples/rust/Cargo.toml --all-targets --frozen -- -D warnings
cargo run --manifest-path examples/rust/Cargo.toml --frozen
```

<details>
<summary>Check core coverage (80% minimum)</summary>

The first two commands install the coverage tools.

```sh
rustup component add llvm-tools-preview
cargo install cargo-llvm-cov --version 0.9.4 --locked
cargo llvm-cov --package openvez-core --locked --fail-under-lines 80
```

</details>

### Test Talk in WebAssembly

Use Node.js 22 or newer. The first target builds Talk for browsers. The second runs the same Rust tests with [Node's built-in WASI support](scripts/run-wasi.cjs), which Node marks as experimental.

```sh
rustup target add wasm32-unknown-unknown wasm32-wasip1
cargo build -p openvez-talk --target wasm32-unknown-unknown --locked
export CARGO_TARGET_WASM32_WASIP1_RUNNER="node $PWD/scripts/run-wasi.cjs"
cargo test -p openvez-core -p openvez-talk --tests --target wasm32-wasip1 --locked
```

## Open a pull request

Run `git diff --check`. Keep commits focused, for example `fix(core): reject blank message IDs`. Explain dependency changes and commit the updated `Cargo.lock`.

Push your branch to your fork and open a PR against `main`. Link the issue and describe what you tested and what you couldn't check. Use `Closes #N` only when the PR covers the whole issue. See [how we track issues](docs/github/README.md).

Code and documentation contributions follow the [Apache License 2.0](LICENSE). Keep third-party license notices with their files.
