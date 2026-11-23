#!/usr/bin/env bash
# run.sh : run Siaga locally (macOS / Linux). Windows: use `npm install` then `npm run dev`.
# Usage:  ./run.sh            install dependencies if needed, start the dev server, open Chrome
#         ./run.sh --no-open  same, without opening a browser
#         ./run.sh stop       stop the dev server
#         ./run.sh status     say whether it is running
# Needs Node.js 20+ (https://nodejs.org). Gemini Nano needs desktop Chrome, see README.
set -uo pipefail
cd "$(cd "$(dirname "$0")" && pwd)"
PORT="${PORT:-5173}"; URL="http://localhost:$PORT"
up() { curl -fs "$URL" >/dev/null 2>&1; }

stop_dev() {
  # npm starts vite as a child, so stop the children and whatever listens on the port.
  if [ -f .dev-server.pid ]; then
    PID="$(cat .dev-server.pid)"; pkill -P "$PID" 2>/dev/null || true; kill "$PID" 2>/dev/null || true; rm -f .dev-server.pid
  fi
  if command -v lsof >/dev/null; then
    PIDS="$(lsof -ti "tcp:$PORT" -sTCP:LISTEN 2>/dev/null || true)"; [ -n "$PIDS" ] && kill $PIDS 2>/dev/null || true
  fi
  sleep 1
  if up; then echo "Could not stop the server on $URL. Close it with Ctrl+C in its terminal."; else echo "Dev server stopped."; fi
}

case "${1:-}" in
  stop) stop_dev; exit 0;;
  status) if up; then echo "Running at $URL"; else echo "Not running"; fi; exit 0;;
  ""|--no-open) ;;
  *) echo "Usage: ./run.sh [--no-open | stop | status]"; exit 1;;
esac

command -v node >/dev/null && command -v npm >/dev/null || { echo "Node.js is not installed (https://nodejs.org)."; exit 1; }
if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  echo "Installing dependencies..."
  { npm ci --no-audit --no-fund >/dev/null 2>&1 || npm install --no-audit --no-fund >/dev/null 2>&1; } || { echo "npm install failed. Run it by hand."; exit 1; }
fi
[ -f .env.local ] || echo "Note: no .env.local, so the app runs in local-rules mode. Copy .env.example to .env.local and fill in your Firebase web config to use Gemini Nano and the cloud."

if up; then echo "Already running at $URL"
else
  nohup npm run dev -- --port "$PORT" --strictPort --host localhost > .dev-server.log 2>&1 &
  echo $! > .dev-server.pid
  for _ in $(seq 1 40); do up && break; sleep 0.5; done
  up || { echo "Dev server did not start. See .dev-server.log"; exit 1; }
  echo "Started at $URL  (stop: ./run.sh stop)"
fi

if [ "${1:-}" != "--no-open" ]; then
  if [ "$(uname)" = "Darwin" ]; then open -a "Google Chrome" "$URL" 2>/dev/null || open "$URL"
  elif command -v google-chrome >/dev/null; then google-chrome "$URL" >/dev/null 2>&1 &
  elif command -v xdg-open >/dev/null; then xdg-open "$URL" >/dev/null 2>&1 &
  else echo "Open $URL in Chrome."; fi
fi
echo "In Chrome: Status -> Start Nano, then Reports -> Load flood sample."
