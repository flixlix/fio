#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
sdk=$(xcrun --sdk iphonesimulator --show-sdk-path)
platform=$(xcrun --sdk iphonesimulator --show-sdk-platform-path)
toolchain=$(dirname "$(dirname "$(xcrun --find swiftc)")")

index() {
  local module=$1
  shift
  mkdir "$out/$module"
  find "${@/#/$PWD/}" -name '*.swift' > "$out/$module.files"
  cd "$out/$module"
  xcrun swiftc -c -emit-module -emit-module-path "$out/$module.swiftmodule" \
    -module-name "$module" -sdk "$sdk" -target arm64-apple-ios18.0-simulator \
    -swift-version 6 -Onone -enable-testing -parse-as-library \
    -enable-batch-mode -j"$(sysctl -n hw.ncpu)" -suppress-warnings \
    -index-store-path "$out/index" -I "$out" \
    -F "$platform/Developer/Library/Frameworks" -I "$platform/Developer/usr/lib" \
    -plugin-path "$toolchain/lib/swift/host/plugins/testing" \
    @"$out/$module.files"
}

(index FioKit FioKit/Sources)
(index Fio Fio Shared) & app=$!
(index FioClip FioClip Shared) & clip=$!
(index FioKitTests FioKit/Tests) & kit_tests=$!
wait "$app"
(index FioTests FioTests) & app_tests=$!
wait "$clip"
wait "$kit_tests"
wait "$app_tests"

cat > "$out/project.json" <<JSON
{
  "indexstores": ["$out/index"],
  "plists": [],
  "xibs": [],
  "xcdatamodels": [],
  "xcmappingmodels": [],
  "test_targets": ["FioTests", "FioKitTests"]
}
JSON
periphery scan --generic-project-config "$out/project.json" --format xcode
