#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."

if [[ $(wasm-bindgen --version) != "wasm-bindgen 0.2.132" ]]; then
    echo "Install wasm-bindgen-cli 0.2.132 to match the Rust crate." >&2
    exit 1
fi

pkg=bindings/wasm/pkg
cargo build --frozen --release -p openvez-wasm --target wasm32-unknown-unknown
wasm-bindgen --target web --out-dir "$pkg" --out-name openvez_talk \
    "${CARGO_TARGET_DIR:-target}/wasm32-unknown-unknown/release/openvez_wasm.wasm"
cp LICENSE bindings/wasm/package.json "$pkg/"
cd "$pkg"
npm pack --offline --ignore-scripts --loglevel error
