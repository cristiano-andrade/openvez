#!/usr/bin/env bash
# Only the explicit fetch step needs network access.
set -euo pipefail
version=$(jq -er '.generators["openapi-generator-cli"]' bindings/targets.json)
jar="openapi-generator-cli-$version.jar"
dir="${CARGO_TARGET_DIR:-target}/http"
sha=e4eec5f1bb97f11f625822089f2cfe03fe3d8ac7e1fd7af23921bc39cc502139

verify() {
    echo "$sha  $1" | sha256sum --check --status || {
        echo "Missing or unexpected $jar. Run bindings/http/generator.sh fetch" >&2
        exit 1
    }
}

case "$1" in
    fetch)
        mkdir -p "$dir"
        tmp=$(mktemp "$dir/download.XXXXXXXX")
        trap 'rm -f -- "$tmp"' EXIT
        curl -fsSL --retry 3 "https://repo.maven.apache.org/maven2/org/openapitools/openapi-generator-cli/$version/$jar" -o "$tmp"
        verify "$tmp"
        mv "$tmp" "$dir/$jar"
        ;;
    generate)
        verify "$dir/$jar"
        out=$2
        cargo run --quiet --frozen -p openvez-board-api --example openapi > "$out/openapi.json"
        java -jar "$dir/$jar" generate -g typescript-fetch -i "$out/openapi.json" -o "$out/client" \
            --global-property=apiDocs=false,modelDocs=false \
            --additional-properties=hideGenerationTimestamp=true,modelPropertyNaming=original
        test "$(cat "$out/client/.openapi-generator/VERSION")" = "$version"
        if grep -rEq '[0-9a-fA-F]{64}' "$out"; then
            echo "Possible credential in generated output" >&2
            exit 1
        fi
        ;;
    *) exit 2 ;;
esac
