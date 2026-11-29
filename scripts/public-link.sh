#!/usr/bin/env bash
# Keep a public https link to the shop alive, and write it to public-url.txt.
#
# Free Cloudflare quick tunnels get dropped after a few hours, and cloudflared
# then retries forever without exiting. This checks the link every
# CHECK_EVERY_S seconds and starts a new tunnel after MAX_FAILURES failed
# checks in a row. The address changes on every restart, so always read it
# from public-url.txt.
#
# Usage: scripts/public-link.sh [port]     (default 8000)
set -u

PORT="${1:-8000}"
URL_FILE="public-url.txt"
LOG_FILE="tunnel.log"
CHECK_EVERY_S=30
MAX_FAILURES=3
START_TIMEOUT_S=120
# Ask Cloudflare's DNS directly: a new address takes a few seconds to publish, and the
# system resolver would cache the "not found" it got in the meantime.
CHECK=(curl -fsS -o /dev/null --doh-url https://cloudflare-dns.com/dns-query)
"${CHECK[@]}" -m 10 https://cloudflare.com 2>/dev/null || CHECK=(curl -fsS -o /dev/null)  # curl without DoH support

command -v cloudflared >/dev/null || { echo "cloudflared is not installed (brew install cloudflared)" >&2; exit 1; }
curl -fsS -m 5 "http://127.0.0.1:${PORT}/healthz" >/dev/null || { echo "nothing answers on port ${PORT}; start the store first" >&2; exit 1; }

tunnel_pid=""
cleanup() { [ -n "$tunnel_pid" ] && kill "$tunnel_pid" 2>/dev/null; rm -f "$URL_FILE"; exit 0; }
trap cleanup INT TERM

start_tunnel() {
  : > "$LOG_FILE"
  cloudflared tunnel --no-autoupdate --protocol http2 --url "http://127.0.0.1:${PORT}" >>"$LOG_FILE" 2>&1 &
  tunnel_pid=$!
  local waited=0 url=""
  while [ "$waited" -lt "$START_TIMEOUT_S" ]; do
    url=$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$LOG_FILE" | grep -v '^https://api\.' | head -1)
    if [ -n "$url" ] && "${CHECK[@]}" -m 10 "${url}/healthz"; then
      echo "$url" > "$URL_FILE"
      echo "$(date '+%H:%M:%S') public link: $url"
      return 0
    fi
    sleep 3 & wait $!; waited=$((waited + 3))
  done
  echo "$(date '+%H:%M:%S') the tunnel did not come up in ${START_TIMEOUT_S}s; retrying" >&2
  kill "$tunnel_pid" 2>/dev/null
  return 1
}

while true; do
  until start_tunnel; do sleep 5; done
  failures=0
  while [ "$failures" -lt "$MAX_FAILURES" ]; do
    sleep "$CHECK_EVERY_S" & wait $!  # so Ctrl-C stops the script straight away
    if "${CHECK[@]}" -m 15 "$(cat "$URL_FILE")/healthz"; then failures=0; else failures=$((failures + 1)); fi
  done
  echo "$(date '+%H:%M:%S') the link stopped answering; starting a new tunnel" >&2
  kill "$tunnel_pid" 2>/dev/null
  rm -f "$URL_FILE"
done
