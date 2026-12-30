#!/usr/bin/env bash
# Issue or revoke a GrillIt creator code: whoever holds one can create one channel.
#
#   worker/creator-code.sh "Bohdan, platform team"   # issue one; prints the link and copies it
#   worker/creator-code.sh                           # asks who it's for
#   worker/creator-code.sh revoke <code or link>     # an unused code stops working
#
# Reads GRILLIT_URL and ADMIN_TOKEN from worker/.dev.vars (written by worker/deploy.sh);
# environment variables of the same name win.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

env_url="${GRILLIT_URL:-}" env_token="${ADMIN_TOKEN:-}"
if [[ -f .dev.vars ]]; then set -a; source .dev.vars; set +a; fi
GRILLIT_URL="${env_url:-${GRILLIT_URL:-}}"; ADMIN_TOKEN="${env_token:-${ADMIN_TOKEN:-}}"
GRILLIT_URL="${GRILLIT_URL%/}"

die() { printf '✗ %s\n' "$1" >&2; exit 1; }
[[ -n "$GRILLIT_URL" ]] || die "No server address. Run worker/deploy.sh, or set GRILLIT_URL=https://…"
[[ -n "$ADMIN_TOKEN" ]] || die "No admin token. Run worker/deploy.sh (stage 5), or set ADMIN_TOKEN=…"
command -v node >/dev/null 2>&1 || die "Node.js is needed (to build and read JSON)."

# post PATH JSON: prints the response body; fails with the server's error message.
post() {
  local out status
  out=$(curl -sS --max-time 20 -w '\n%{http_code}' -X POST "$GRILLIT_URL$1" \
    -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" -d "$2") || die "No connection to $GRILLIT_URL"
  status="${out##*$'\n'}"; out="${out%$'\n'*}"
  if [[ "$status" != 2* ]]; then
    local msg; msg=$(node -e 'try{console.log(JSON.parse(require("fs").readFileSync(0)).error||"")}catch{}' <<<"$out")
    [[ "$status" == 403 ]] && die "The server refused the admin token (403). Is ADMIN_TOKEN in worker/.dev.vars the one set on Cloudflare?"
    die "The server answered $status${msg:+: $msg}"
  fi
  printf '%s' "$out"
}
field() { node -e 'const j=JSON.parse(require("fs").readFileSync(0));console.log(j[process.argv[1]]??"")' "$1"; }

if [[ "${1:-}" == "revoke" ]]; then
  code="${2:-}"; code="${code##*/c/}"; code="${code%%[?#]*}"
  [[ -n "$code" ]] || die "Usage: worker/creator-code.sh revoke <code or link>"
  resp=$(post /admin/creator-codes/revoke "$(node -p 'JSON.stringify({code: process.argv[1]})' "$code")")
  [[ "$(field revoked <<<"$resp")" == "true" ]] || die "Nothing revoked: that code is unknown, already used or already revoked."
  printf '✓ Revoked. That creator code no longer works.\n'
  exit 0
fi

note="${*:-}"
if [[ -z "$note" ]]; then
  [[ -t 0 ]] || die "Usage: worker/creator-code.sh \"who it's for\""
  read -r -p "Who is it for (e.g. 'Bohdan, platform team')? " note
fi
[[ -n "$note" ]] || die "Say who the code is for, so you can tell codes apart later."

resp=$(post /admin/creator-codes "$(node -p 'JSON.stringify({note: process.argv[1]})' "$note")")
link=$(field link <<<"$resp"); code=$(field code <<<"$resp")
[[ -n "$link" ]] || die "Unexpected answer from the server: $resp"

printf '✓ Creator code for %s\n\n  %s\n\n' "$note" "$link"
if command -v pbcopy >/dev/null 2>&1; then printf '%s' "$link" | pbcopy; printf '  Copied to the clipboard.\n'; fi
printf '  Send the link; it works once. On the iPhone, open it, or copy it and tap\n'
printf '  GrillIt › Create channel. It is not shown again.\n'
printf '  To revoke it before it is used: worker/creator-code.sh revoke %s\n' "$code"
