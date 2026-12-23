#!/usr/bin/env bash
# Gives Playwright a Chromium where its download is blocked: uses the one the machine has.
set -euo pipefail
pnpm exec playwright install chromium >/dev/null 2>&1 && exit 0
have=$(ls -d /opt/pw-browsers/chromium /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | head -1)
[ -n "$have" ] || { echo "no Chromium to use"; exit 1; }
[ ! -d "$have" ] || have=$(find -L "$have" -name chrome -type f | head -1)
pnpm exec playwright install chromium --dry-run | sed -n 's/^ *Install location: *//p' | grep chromium | while read -r folder; do
  case $folder in
    *headless*) file=$folder/chrome-headless-shell-linux64/chrome-headless-shell ;;
    *) file=$folder/chrome-linux64/chrome ;;
  esac
  mkdir -p "$(dirname "$file")"
  ln -sf "$have" "$file"
  touch "$folder/INSTALLATION_COMPLETE"
done
