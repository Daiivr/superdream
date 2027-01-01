#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cd "$ROOT"
mkdir -p dist/vendor/{mgba,three} dist/samples
npm pack --ignore-scripts --pack-destination "$TMP" @wasm-gaming/mgba-wasm@0.3.1 three@0.180.0
cd "$TMP"
sha512sum -c <<'SHAS'
b30f363652e1ae67b53b63d8b553108590e6115602c101e709daaeda1326679eff7533cce78f4507b7d3aa2ecb2143cc4d9b4c9f13d6f28361cd95efa6d1400d  wasm-gaming-mgba-wasm-0.3.1.tgz
a3eab2700319ae1f93b04d351aa594c5420a47500bd12f29abbcc3918390c3c1aa7d7f1bf15a022985281db8625f98feee1afc5ecb870d553afa09102502a0f7  three-0.180.0.tgz
SHAS
for f in mgba.js mgba.wasm; do tar xOzf wasm-gaming-mgba-wasm-0.3.1.tgz "package/dist/mgba/$f" > "$ROOT/dist/vendor/mgba/$f"; done
for f in three.module.min.js three.core.min.js; do tar xOzf three-0.180.0.tgz "package/build/$f" > "$ROOT/dist/vendor/three/$f"; done
tar xOzf three-0.180.0.tgz package/LICENSE > "$ROOT/dist/vendor/three/LICENSE.txt"
python3 "$ROOT/src/samples/fixture.py" "$TMP/sample"
cp "$TMP/sample/Library/Application Support/Games/a3a4f2622911c92a6205336ffcbb578005060fe7.gba" "$ROOT/dist/samples/sunseed.gba"
cp "$ROOT/src/samples/LICENSE" "$ROOT/dist/samples/LICENSE.txt"
cd "$ROOT"
node scripts/make-cover.cjs
node tests/core.test.cjs
echo "Ready: python3 -m http.server 8080 --directory dist"
