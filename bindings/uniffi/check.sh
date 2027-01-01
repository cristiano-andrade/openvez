#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."

language=${1:-}
case "$language" in
    swift|kotlin|python|ruby) ;;
    *) echo "Usage: $0 swift|kotlin|python [new-venv]|ruby" >&2; exit 2 ;;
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
examples="$PWD/examples"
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
elif [[ $language == kotlin ]]; then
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
elif [[ $language == python ]]; then
    # A caller can keep a fresh environment without modifying an existing one.
    venv=${2:-"$stage/venv"}
    mkdir -- "$venv"
    venv=$(realpath "$venv")
    python3 -m venv --without-pip "$venv"
    python="$venv/bin/python"
    "$python" --version
    site=$("$python" -I -c 'import sysconfig; print(sysconfig.get_path("platlib"))')
    package="$site/openvez_talk"
    mkdir "$package"
    install -m 644 "$src/openvez_uniffi.py" "$package/__init__.py"
    install -m 755 "$sdk/libopenvez_uniffi.so" "$package"
    cd "$stage"
    "$python" -I "$examples/python/main.py" "$traces"
else
    export GEM_HOME="$stage/gems" GEM_PATH="$stage/gems"
    ruby --version
    ruby -S gem install --norc --local --no-document \
        "${CARGO_TARGET_DIR:-target}/uniffi-tools/ffi-1.17.4-x86_64-linux-gnu.gem"
    install -m 644 "$src/openvez_uniffi.rb" "$sdk"
    cd "$stage"
    LD_LIBRARY_PATH="$sdk${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}" \
        ruby -I "$sdk" "$examples/ruby/main.rb" "$traces"
fi
