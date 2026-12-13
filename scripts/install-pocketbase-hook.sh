#!/usr/bin/env bash
set -eu

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
HOOK_SOURCE="${SCRIPT_DIR}/../pb_hooks/studymap.pb.js"
POCKETBASE_DIR="/var/lib/pocketbase"
HOOK_DIR="${POCKETBASE_DIR}/pb_hooks"
HOOK_TARGET="${HOOK_DIR}/studymap.pb.js"
POCKETBASE_URL="http://127.0.0.1:8090"

if [ "$(id -u)" -ne 0 ]; then
  echo "Run this script with sudo." >&2
  exit 1
fi

if [ ! -f "$HOOK_SOURCE" ]; then
  echo "PocketBase hook source not found: $HOOK_SOURCE" >&2
  exit 1
fi

install -d -o pocketbase -g pocketbase -m 0750 "$HOOK_DIR"
install -o pocketbase -g pocketbase -m 0640 "$HOOK_SOURCE" "$HOOK_TARGET"
systemctl restart pocketbase

if ! systemctl is-active --quiet pocketbase; then
  echo "PocketBase service did not become active." >&2
  systemctl status pocketbase --no-pager >&2 || true
  exit 1
fi

healthy=false
for attempt in 1 2 3 4 5 6 7 8 9 10; do
  if curl --silent --show-error --fail "${POCKETBASE_URL}/api/health" >/dev/null; then
    healthy=true
    break
  fi
  sleep 2
done

if [ "$healthy" != true ]; then
  echo "PocketBase health check failed after restart." >&2
  exit 1
fi

route_status="$(curl --silent --output /dev/null --write-out '%{http_code}' \
  --request POST \
  --header 'Content-Type: application/json' \
  --data '{"operation":"read","path":"studyMapHealthChecks/probe"}' \
  "${POCKETBASE_URL}/api/studymap/store")"

if [ "$route_status" != "401" ]; then
  echo "StudyMap hook route check failed: expected HTTP 401, received HTTP ${route_status}." >&2
  echo "Check PocketBase logs and confirm its working directory is ${POCKETBASE_DIR}." >&2
  exit 1
fi

echo "PocketBase is healthy and the StudyMap hook route is registered (HTTP 401 without auth)."
