# Contributing to OpenVez

Start with the [architecture](docs/architecture/README.md) and [brand guide](docs/brand/README.md). Use synthetic examples. Never attach a real conversation, personal photo, voice sample, clinical information or credentials. A short written description of the problem is enough.

## Check the documentation

Run from the repository root using Python 3.9 or newer. The scripts use only the standard library.

```sh
python3 docs/architecture/examples/validate.py
python3 docs/github/validate.py
```

The first check validates the sample board and the references in its bilingual catalogs and test traces. The second checks the import specification. Neither executes an application or calls GitHub.

## Rust quality checks

Install [rustup](https://rustup.rs/) and a native linker. From the root of a clean checkout, Cargo uses [the pinned stable toolchain](rust-toolchain.toml) with rustfmt and Clippy. The workspace uses Rust edition 2024 and a single committed `Cargo.lock`. Build and test the library and its documentation example with the following commands.

```sh
cargo build --workspace --locked
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --all-features --locked -- -D warnings
cargo test --workspace --all-features --locked
cargo test --workspace --doc --locked
git diff --check
```

For local coverage, install the tools once per toolchain and run the coverage check. Report missing tools explicitly. Keep at least 80% line coverage in the core and test meaningful error paths. Keep domain tests independent of network services.

```sh
rustup component add llvm-tools-preview
cargo install cargo-llvm-cov --version 0.9.4 --locked
cargo llvm-cov --package openvez-core --locked --fail-under-lines 80
```

## Issues and pull requests

Search existing open and closed issues first. Write a descriptive English title without prefixes. Include expected behavior, acceptance criteria, tests, and limits. Use the [Project workflow](docs/github/README.md) for status and priority. Keep one issue per independently reviewable change. Reuse the original issue when an attempt is incomplete.

Branch from the current default branch. Use small Conventional Commits, for example `feat(core): validate message identifiers`. Submit related implementation, tests and documentation together. Explain new dependencies and update Cargo.lock. Never commit secrets, temporary output or local settings.

For UI changes, include keyboard and non-audio evidence, both locales, narrow screens, enlarged text, high contrast and offline reload. Identify tested browsers, assistive technologies and remaining gaps. For bindings, demonstrate an installed consumer. For the API, include authorization and conflict tests. Mark unrelated checks as inapplicable with a reason.

Open a focused PR with evidence and a link to the issue. Use `Closes #N` only for complete scope. Verify the remote head and CI. Keep the item In Review until merge. Before marking Done, verify the target branch, acceptance criteria and checks, then record the delivery links. A failing or unverified delivery stays open.

## Licensing

The bundled fonts include their own licenses. A project-wide software and artwork license has not been selected. Resolve those terms before a public package release or reuse outside the project.
