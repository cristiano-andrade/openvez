#!/usr/bin/env bash
# Called by xtask with a verified source tree and an empty package directory.
set -euo pipefail
language=$1
src=$2
sdk=$3
tools="$CARGO_TARGET_DIR/uniffi-tools"
lib="$CARGO_TARGET_DIR/debug/libopenvez_uniffi.so"

install -m 644 LICENSE "$sdk"
case "$language" in
    swift)
        swiftc --version
        install -m 755 "$lib" "$sdk"
        install -m 644 "$src/OpenVezTalkFFI.h" "$sdk"
        install -m 644 "$src/OpenVezTalkFFI.modulemap" "$sdk/module.modulemap"
        swiftc -emit-library -emit-module -module-name OpenVezTalk \
            -emit-module-path "$sdk/OpenVezTalk.swiftmodule" -I "$sdk" -L "$sdk" \
            -lopenvez_uniffi "$src/OpenVezTalk.swift" -o "$sdk/libOpenVezTalk.so"
        ;;
    kotlin)
        install -m 755 "$lib" "$sdk"
        "$tools/kotlinc/bin/kotlinc" -version
        "$tools/kotlinc/bin/kotlinc" -classpath "$tools/jna.jar" \
            "$src/org/openvez/talk/openvez_uniffi.kt" -d "$sdk/OpenVezTalk.jar"
        ;;
    python)
        mkdir "$sdk/openvez_talk"
        install -m 644 "$src/openvez_uniffi.py" "$sdk/openvez_talk/__init__.py"
        install -m 755 "$lib" "$sdk/openvez_talk"
        ;;
    ruby)
        install -m 755 "$lib" "$sdk"
        install -m 644 "$src/openvez_uniffi.rb" "$sdk"
        ;;
    http-typescript)
        cp bindings/http/{index.ts,package.json} "$sdk/"
        cp -R "$src/client" "$src/openapi.json" "$sdk/"
        cd "$sdk"
        tsc --strict --target ES2022 --module Node16 --resolveJsonModule --declaration --outDir dist index.ts
        npm pack --offline --ignore-scripts --loglevel error
        ;;
    javascript)
        cp bindings/wasm/package.json "$src"/* "$sdk/"
        cd "$sdk"
        npm pack --offline --ignore-scripts --loglevel error
        ;;
    *) exit 2 ;;
esac
