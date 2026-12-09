#!/bin/sh
set -eu
cd "$(dirname "$0")"
[ -x backend/.venv/bin/python ] || { echo 'Run ./setup.sh first.' >&2; exit 1; }
exec backend/.venv/bin/python scripts/local.py start
