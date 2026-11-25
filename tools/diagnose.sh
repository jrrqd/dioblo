#!/usr/bin/env bash
# Boots a static server, runs the game in real headless Chrome on a synthetic
# clock (?diag=1), and prints the health report the page writes into the DOM.
# This is the only check that exercises the real browser paths: Web Audio,
# a real canvas and a real DOM.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${PORT:-8799}"
FRAMES="${FRAMES:-6000}"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

if [ ! -x "$CHROME" ]; then
  echo "Chrome not found at $CHROME" >&2
  exit 2
fi

cd "$ROOT"
python3 tools/serve.py "$PORT" >/dev/null 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
sleep 1.2

OUT="$(mktemp)"
"$CHROME" --headless=new --disable-gpu --no-sandbox --mute-audio \
  --autoplay-policy=no-user-gesture-required \
  --virtual-time-budget=90000 \
  --dump-dom "http://localhost:$PORT/?diag=1&frames=$FRAMES" >"$OUT" 2>/dev/null

python3 - "$OUT" <<'PY'
import sys, re, html, json
dom = open(sys.argv[1], encoding='utf-8', errors='replace').read()
m = re.search(r'<pre id="diag-report"[^>]*>(.*?)</pre>', dom, re.S)
if not m:
    print("FAILED: no diag report in the DOM. The page probably threw before diag ran.")
    sys.exit(1)
try:
    rep = json.loads(html.unescape(m.group(1)))
except Exception as e:
    print("FAILED: diag report is not valid JSON:", e)
    sys.exit(1)
print(json.dumps(rep, indent=2))
if not rep.get("ok"):
    print("\nFAILED: diagnostic reported errors")
    sys.exit(1)
print("\nBROWSER DIAGNOSTIC PASSED")
PY
