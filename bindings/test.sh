#!/usr/bin/env bash
# Consume only the assembled package from xtask, never its generated source tree.
set -euo pipefail
language=$1
sdk=$2
traces=$3
examples="$PWD/examples"
tools=$(realpath "${CARGO_TARGET_DIR:-target}")/uniffi-tools
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT

case "$language" in
    swift)
        swiftc -I "$sdk" -L "$sdk" -lOpenVezTalk -lopenvez_uniffi \
            examples/swift/main.swift -o "$stage/client"
        cd "$stage"
        LD_LIBRARY_PATH="$sdk" ./client "$traces"
        ;;
    kotlin)
        java -version
        deps="$sdk/OpenVezTalk.jar:$tools/jna.jar:$tools/gson.jar"
        "$tools/kotlinc/bin/kotlinc" -classpath "$deps" examples/kotlin/Main.kt \
            -include-runtime -d "$stage/client.jar"
        cd "$stage"
        java -Djna.library.path="$sdk" -cp "client.jar:$deps" MainKt "$traces"
        ;;
    python)
        venv=${OPENVEZ_PYTHON_VENV:-"$stage/venv"}
        mkdir -- "$venv"
        venv=$(realpath "$venv")
        python3 -m venv --without-pip "$venv"
        python="$venv/bin/python"
        "$python" --version
        site=$("$python" -I -c 'import sysconfig; print(sysconfig.get_path("platlib"))')
        cp -R "$sdk/openvez_talk" "$site/"
        cd "$stage"
        "$python" -I "$examples/python/main.py" "$traces"
        ;;
    ruby)
        export GEM_HOME="$stage/gems" GEM_PATH="$stage/gems"
        ruby --version
        ruby -S gem install --norc --local --no-document "$tools/ffi-1.17.4-x86_64-linux-gnu.gem"
        cd "$stage"
        LD_LIBRARY_PATH="$sdk${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}" \
            ruby -I "$sdk" "$examples/ruby/main.rb" "$traces"
        ;;
    javascript)
        npm install --prefix "$stage" --offline --ignore-scripts --no-save --no-package-lock \
            --no-audit --no-fund "$sdk"/*.tgz
        cp examples/javascript/main.js "$stage/"
        tsc --noEmit --strict --allowJs --checkJs --module esnext --moduleResolution bundler \
            --target esnext "$stage/main.js"
        node scripts/check-wasm.cjs "$stage" "$traces"
        ;;
    *) exit 2 ;;
esac
