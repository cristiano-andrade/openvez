#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."

cargo xtask sdk package javascript >&2
# Keep the original local npm installation path and archive name on stdout.
sdk="${CARGO_TARGET_DIR:-target}/sdk/javascript/package"
mkdir -p bindings/wasm/pkg
cp "$sdk"/* bindings/wasm/pkg/
basename "$sdk"/*.tgz
