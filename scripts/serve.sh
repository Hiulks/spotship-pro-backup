#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
PORT="${PORT:-3000}"
HOST="${HOST:-127.0.0.1}"

# Free port if a stale next process holds it
if command -v lsof >/dev/null 2>&1; then
  PIDS=$(lsof -t -i:"$PORT" 2>/dev/null || true)
  if [ -n "$PIDS" ]; then
    echo "Stopping stale process on :$PORT ..."
    kill $PIDS 2>/dev/null || true
    sleep 1
  fi
fi

if [ ! -d .next ]; then
  echo "No build found — running npm run build ..."
  npm run build
fi

echo "Starting Flonkstack Pro at http://$HOST:$PORT"
exec npm start -- -H "$HOST" -p "$PORT"
