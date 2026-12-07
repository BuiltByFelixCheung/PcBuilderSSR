#!/usr/bin/env bash
# Start the ASP.NET Core API and the React Router dev server together.
#
#   ./dev.sh
#
# Ctrl+C (or either started service exiting) stops what this script started.
# Any service already running on its port is reused and left untouched.
# Prerequisites: PostgreSQL + Redis running, `npm install` already done in Frontend/.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

API_PROJECT="PcBuilderBackend.Api/PcBuilderBackend.Api.csproj"
API_URL="http://localhost:5155"
API_HEALTH_URL="$API_URL/api/catalog/chassis?pageSize=1"
WEB_URL="http://localhost:5173"
READY_TIMEOUT_SECONDS=90

API_PID=""
WEB_PID=""

is_up() {
  curl -sf --max-time 1 "$1" >/dev/null 2>&1
}

stop_service() {
  local pid="${1:-}"
  [[ -n "$pid" ]] || return 0
  # Kill the command's direct child too (npm -> react-router, dotnet run -> app),
  # otherwise the dev server or API can be orphaned.
  pkill -TERM -P "$pid" 2>/dev/null || true
  kill -TERM "$pid" 2>/dev/null || true
}

cleanup() {
  trap - EXIT INT TERM
  stop_service "$WEB_PID"
  stop_service "$API_PID"
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

if is_up "$API_HEALTH_URL"; then
  echo "Backend already running at $API_URL; reusing it."
else
  echo "Starting backend..."
  (
    cd Backend/src
    exec dotnet run --project "$API_PROJECT"
  ) &
  API_PID=$!

  echo "Waiting for API at $API_URL ..."
  ready=false
  for ((attempt = 1; attempt <= READY_TIMEOUT_SECONDS; attempt++)); do
    if ! kill -0 "$API_PID" 2>/dev/null; then
      echo "Backend exited before becoming ready." >&2
      exit 1
    fi
    if is_up "$API_HEALTH_URL"; then
      ready=true
      break
    fi
    sleep 1
  done

  if [[ "$ready" != true ]]; then
    echo "Backend did not become ready within ${READY_TIMEOUT_SECONDS}s." >&2
    exit 1
  fi
fi

if is_up "$WEB_URL/"; then
  echo "Frontend already running at $WEB_URL; reusing it."
else
  echo "Starting frontend..."
  (
    cd Frontend
    exec npm run dev
  ) &
  WEB_PID=$!
fi

echo
echo "Backend:  $API_URL"
echo "Frontend: $WEB_URL"
if [[ -n "$API_PID" || -n "$WEB_PID" ]]; then
  echo "Press Ctrl+C to stop the services this script started."
else
  echo "Both services were already running; nothing to manage."
  exit 0
fi
echo

# Exit (and clean up the service(s) we started) when one of them stops.
if [[ -n "$API_PID" && -n "$WEB_PID" ]]; then
  wait -n "$API_PID" "$WEB_PID"
elif [[ -n "$API_PID" ]]; then
  wait "$API_PID"
else
  wait "$WEB_PID"
fi
