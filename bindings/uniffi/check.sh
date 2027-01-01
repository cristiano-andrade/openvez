#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."

language=${1:-}
case "$language" in
    swift|kotlin) ;;
    *) echo "Usage: $0 swift|kotlin" >&2; exit 2 ;;
esac

if [[ $(uniffi-bindgen --version) != "uniffi-bindgen 0.33.0" ]]; then
    echo "Install uniffi-bindgen 0.33.0 to match the Rust library." >&2
    exit 1
fi

stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
sdk="$stage/sdk"
src="$stage/generated"
traces="$PWD/docs/architecture/examples/transitions.json"
mkdir "$sdk" "$src"

cargo build --frozen -p openvez-uniffi
install -m 755 "${CARGO_TARGET_DIR:-target}/debug/libopenvez_uniffi.so" "$sdk"
uniffi-bindgen generate --metadata-no-deps --no-format --language "$language" \
    --out-dir "$src" "$sdk/libopenvez_uniffi.so"

if [[ $language == swift ]]; then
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
else
    tools=$(realpath "${CARGO_TARGET_DIR:-target}/uniffi-tools")
    compiler="$tools/kotlinc/bin/kotlinc"
    "$compiler" -version
    java -version
    "$compiler" -classpath "$tools/jna.jar" "$src/org/openvez/talk/openvez_uniffi.kt" \
        -d "$sdk/OpenVezTalk.jar"
    deps="$sdk/OpenVezTalk.jar:$tools/jna.jar:$tools/gson.jar"
    "$compiler" -classpath "$deps" examples/kotlin/Main.kt -include-runtime -d "$stage/client.jar"
    cd "$stage"
    java -Djna.library.path="$sdk" -cp "client.jar:$deps" MainKt "$traces"
fi
