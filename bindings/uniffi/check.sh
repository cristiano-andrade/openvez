#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
case "${1:-}" in
    swift|kotlin|ruby) ;;
    python) export OPENVEZ_PYTHON_VENV=${2:-} ;;
    *) echo "Usage: $0 swift|kotlin|python [new-venv]|ruby" >&2; exit 2 ;;
esac
exec cargo xtask sdk test "$1"
