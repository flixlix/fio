#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
dest=Shared/Resources/Fonts
mkdir -p "$dest"

expected="711c6243cdc5431f9cc966e4de18bfb940365bad81acffd1e7948dbe3f254386  Satoshi-Regular.otf
93330866d109f6b2e298748958ec6fa4010cacef586783f281a0b268cab7fc6e  Satoshi-Medium.otf
50e4f9b7c1864c50761d729d6001bfac708c80457fa6fc41559a8ab1bd2573ff  Satoshi-Bold.otf"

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
for weight in Regular Medium Bold; do
  cp "$root/Fonts/OTF/Satoshi-$weight.otf" "$dest/"
done
cp "$root/License/FFL.txt" "$dest/Satoshi-FFL.txt"

if ! (cd "$dest" && echo "$expected" | sha -c --status -); then
  echo "Satoshi from Fontshare no longer matches the expected files. Check the new release and update the hashes in $0." >&2
  exit 1
fi
echo "Fetched Satoshi into $dest"
