#!/bin/bash
# Renders the Steam artwork to steam/art. Needs Google Chrome on macOS.
cd "$(dirname "$0")"; OUT="$(cd ../.. && pwd)/steam/art"; mkdir -p "$OUT"; P="$(mktemp -d)"
shot() { "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$P/p$1" --no-first-run --allow-file-access-from-files --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --virtual-time-budget=8000 --window-size=$3,$4 --screenshot="$P/$1.png" "file://$PWD/art.html#$1" >/dev/null 2>&1; sips -z $6 $5 "$P/$1.png" --out "$OUT/$2.png" >/dev/null; }
shot capsule capsule 1200 1800 600 900 &
shot wide wide-capsule 1840 860 920 430 &
shot hero hero-banner 3840 1240 3840 1240 &
shot logo logo 2560 1440 1280 720 &
wait
rm -rf "$P"; ls -la "$OUT"
