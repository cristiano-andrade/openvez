#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."

client=$(mktemp -d)
trap 'rm -rf -- "$client"' EXIT
archive=$(bindings/wasm/build.sh)
npm install --prefix "$client" --offline --ignore-scripts --no-save --no-package-lock \
    --no-audit --no-fund "$PWD/bindings/wasm/pkg/$archive"
cp examples/javascript/main.js "$client/"
tsc --noEmit --strict --allowJs --checkJs --module esnext --moduleResolution bundler \
    --target esnext "$client/main.js"
node scripts/check-wasm.cjs "$client"
