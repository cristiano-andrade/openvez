#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
tools="${CARGO_TARGET_DIR:-target}/uniffi-tools"
mkdir -p "$tools"
cd "$tools"

gem_file=ffi-1.17.4-x86_64-linux-gnu.gem
curl -fsSL --retry 3 "https://rubygems.org/gems/$gem_file" -o "$gem_file"
echo "9d3db14c2eae074b382fa9c083fe95aec6e0a1451da249eab096c34002bc752d  $gem_file" | sha256sum --check
