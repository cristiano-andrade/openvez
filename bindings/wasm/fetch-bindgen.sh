#!/usr/bin/env bash
# Install the pinned CLI in the CI runner's temporary directory.
set -euo pipefail
version=$(jq -er '.generators["wasm-bindgen"]' "$GITHUB_WORKSPACE/bindings/targets.json")
archive="wasm-bindgen-$version-x86_64-unknown-linux-musl"
cd "$RUNNER_TEMP"
curl -fsSL --retry 3 "https://github.com/wasm-bindgen/wasm-bindgen/releases/download/$version/$archive.tar.gz" -o bindgen.tar.gz
echo "b541dbefbab6f8aa68dd86bc0f52a3877bd5ef042bc851639616536ead9bc630  bindgen.tar.gz" | sha256sum -c -
tar -xzf bindgen.tar.gz --strip-components=1 "$archive/wasm-bindgen"
echo "$RUNNER_TEMP" >> "$GITHUB_PATH"
