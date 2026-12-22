#!/bin/bash
# Builds the Steam Deck zip. Usage: tools/steam-deck.sh path/to/electron-vXX-linux-x64.zip output-folder
set -e
EL="$1"; OUT="$2"; cd "$(dirname "$0")/.."; T="$(mktemp -d)"; D="$T/Neon Requiem"
node build.js; mkdir -p "$D/runtime"; unzip -q "$EL" -d "$D/runtime"
mv "$D/runtime/electron" "$D/runtime/neon-requiem"; rm -f "$D/runtime/resources/default_app.asar"
find "$D/runtime/locales" -type f ! -name 'en-US*' -delete
mkdir -p "$D/runtime/resources/app"; cp steam/app/* "$D/runtime/resources/app/"; cp -R dist "$D/runtime/resources/app/game"; rm "$D/runtime/resources/app/game/sw.js"
cp steam/NeonRequiem steam/set-artwork.py steam/README.txt "$D/"; cp -R steam/art "$D/art"
V="$(date -u +%Y%m%d%H%M%S)"; echo "{\"version\": $V}" > "$D/runtime/resources/app/build.json";  chmod +x "$D/NeonRequiem" "$D/set-artwork.py" "$D/runtime/neon-requiem"
mkdir -p "$OUT"; O="$(cd "$OUT" && pwd)"
# The two files that installed copies read to update themselves
tar -czf "$O/game.tar.gz" -C "$D/runtime/resources/app/game" .
H="$( (sha256sum "$O/game.tar.gz" 2>/dev/null || shasum -a 256 "$O/game.tar.gz") | cut -d' ' -f1)"; echo "{\"version\": $V, \"sha256\": \"$H\"}" > "$O/game.json"
Z="$(cd "$OUT" && pwd)/Neon-Requiem-Steam-Deck.zip"; rm -f "$Z"; (cd "$T" && zip -qry -X "$Z" "Neon Requiem"); rm -rf "$T"; ls -la "$Z"
