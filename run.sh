#!/usr/bin/env bash
# Serve the ClickUp UI clone locally (sin cachear textos: cambios al instante).
set -e
PORT="${1:-8080}"
echo "ClickUp UI clone \u2192 http://localhost:${PORT}"
exec python3 "$(dirname "$0")/tools/serve.py" "$PORT"
