#!/bin/zsh
set -eu
SCRIPT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
exec /opt/homebrew/bin/python3 "$SCRIPT_DIR/recover-admission.py"
