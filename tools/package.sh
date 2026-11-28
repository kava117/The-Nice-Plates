#!/bin/sh
# Full rebuild, audit walk, PDF backup, script PDF, and a zip of the folder named after it.
# Needs the static server on :8765 (python3 -m http.server 8765 --bind 127.0.0.1).
set -e
cd "$(dirname "$0")/.."
NAME=$(basename "$(pwd)")
sh tools/build.sh
ALLOW_MISSING=struggle.mp4,demo-backup.mp4 python3 tools/audit.py 16 | tail -1   # 16 s: every slide has finished what the press started
python3 tools/backup.py | tail -1
python3 tools/scriptpdf.py
cd .. && rm -f "$NAME.zip" && zip -qr "$NAME.zip" "$NAME" -x "$NAME/node_modules/*" "$NAME/shots/*" "$NAME/package-lock.json" "$NAME/.git/*" "$NAME/.gitignore" "$NAME/vercel.json" && ls -la "$NAME.zip"
