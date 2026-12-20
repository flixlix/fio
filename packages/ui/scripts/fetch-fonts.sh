#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
dest=src/fonts
mkdir -p "$dest"

expected="e739aff9b4d02c264341d6d4872edcda28e79373aeda936f659566a1cd3eb47f  Satoshi-Variable.woff2
e7b4e0ec5fbb156df444371d62c3506fe6256db6ffb55c4982dddbb44e2de351  Satoshi-VariableItalic.woff2"

sha() {
  if command -v sha256sum >/dev/null; then sha256sum "$@"; else shasum -a 256 "$@"; fi
}

if (cd "$dest" && echo "$expected" | sha -c --status - 2>/dev/null); then
  exit 0
fi

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fsSL -o "$tmp/satoshi.zip" "https://api.fontshare.com/v2/fonts/download/satoshi"
unzip -q "$tmp/satoshi.zip" -d "$tmp"
root="$tmp/Satoshi_Complete"
for file in Satoshi-Variable.woff2 Satoshi-VariableItalic.woff2; do
  cp "$root/Fonts/WEB/fonts/$file" "$dest/"
done
cp "$root/License/FFL.txt" "$dest/Satoshi-FFL.txt"

if ! (cd "$dest" && echo "$expected" | sha -c --status -); then
  echo "Satoshi from Fontshare no longer matches the expected files. Check the new release and update the hashes in $0." >&2
  exit 1
fi
echo "Fetched Satoshi into $dest"
