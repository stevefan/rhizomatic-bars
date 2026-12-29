#!/bin/sh
set -eu
# Fetch only the exact upstream versions used for this demonstration.
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git init -q "$tmp/r"
git -C "$tmp/r" fetch -q --depth=1 https://github.com/bombadil-labs/rhizomatic.git fd24f20c09dddc0fe438818200b4a4a2e2da73c2
git -C "$tmp/r" checkout -q FETCH_HEAD -- typescript/src LICENSE-MIT
curl -fsSL https://raw.githubusercontent.com/wendell-britt/bars-engine/1f40ea447ced2bc2a06f449bab2fe129f7fa183f/src/lib/quest-grammar/move-engine.ts -o "$tmp/moves.ts"
echo "3d0ff4fd110b5fe315f5e02f8e9facd47a7f7b72d2d7a2b96428233d82793764  $tmp/moves.ts" | shasum -a 256 -c -
mkdir -p upstream
cp -R "$tmp/r/typescript/src" upstream/
cp "$tmp/r/LICENSE-MIT" "$tmp/moves.ts" upstream/
