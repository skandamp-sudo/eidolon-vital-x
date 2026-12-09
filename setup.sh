#!/bin/sh
set -eu
cd "$(dirname "$0")"
command -v uv >/dev/null || { echo 'Install uv and reopen the terminal.' >&2; exit 1; }
exec uv run --no-project --python 3.12 scripts/local.py setup
