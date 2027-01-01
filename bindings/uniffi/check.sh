#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."

language=swift
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
sdk="$stage/sdk"
src="$stage/generated"
traces="$PWD/docs/architecture/examples/transitions.json"
mkdir "$sdk" "$src"

cargo build --locked -p openvez-uniffi
install -m 755 "${CARGO_TARGET_DIR:-target}/debug/libopenvez_uniffi.so" "$sdk"
uniffi-bindgen generate --metadata-no-deps --no-format --language "$language" \
    --out-dir "$src" "$sdk/libopenvez_uniffi.so"

swiftc --version
install -m 644 "$src/OpenVezTalkFFI.h" "$sdk"
install -m 644 "$src/OpenVezTalkFFI.modulemap" "$sdk/module.modulemap"
swiftc -emit-library -emit-module -module-name OpenVezTalk \
    -emit-module-path "$sdk/OpenVezTalk.swiftmodule" -I "$sdk" -L "$sdk" \
    -lopenvez_uniffi "$src/OpenVezTalk.swift" -o "$sdk/libOpenVezTalk.so"
swiftc -I "$sdk" -L "$sdk" -lOpenVezTalk -lopenvez_uniffi \
    examples/swift/main.swift -o "$stage/client"
cd "$stage"
LD_LIBRARY_PATH="$sdk" ./client "$traces"
