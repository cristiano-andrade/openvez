#!/usr/bin/env bash
# Build tools for the Linux example. Gson is only used to read the test fixture.
set -euo pipefail
cd "$(dirname "$0")/../.."
tools="${CARGO_TARGET_DIR:-target}/uniffi-tools"
mkdir -p "$tools"
cd "$tools"

curl -fsSL --retry 3 https://github.com/JetBrains/kotlin/releases/download/v2.2.21/kotlin-compiler-2.2.21.zip -o kotlin.zip
curl -fsSL --retry 3 https://repo.maven.apache.org/maven2/net/java/dev/jna/jna/5.17.0/jna-5.17.0.jar -o jna.jar
curl -fsSL --retry 3 https://repo.maven.apache.org/maven2/com/google/code/gson/gson/2.13.2/gson-2.13.2.jar -o gson.jar
sha256sum --check <<'CHECKSUMS'
a623871f1cd9c938946948b70ef9170879f0758043885bbd30c32f024e511714  kotlin.zip
b3a9408e7c51e08ef0e3bfcc08f443f6ec0f6191ba8cd7c18d53d2b22e5bdbc0  jna.jar
dd0ce1b55a3ed2080cb70f9c655850cda86c206862310009dcb5e5c95265a5e0  gson.jar
CHECKSUMS
unzip -qo kotlin.zip
