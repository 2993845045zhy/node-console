#!/bin/bash
set -euo pipefail

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "请在安装了 Xcode 的 Mac 上运行此脚本。" >&2
  exit 2
fi
if [[ ! "${1:-}" =~ ^[A-Z0-9]{10}$ ]]; then
  echo "用法 ./build.sh <10 位 Apple Developer Team ID>" >&2
  exit 2
fi

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
xcodebuild -project NodeWidget.xcodeproj -scheme "Node Console" \
  -configuration Release -destination "platform=macOS" -derivedDataPath "$PWD/.build" \
  DEVELOPMENT_TEAM="$1" -allowProvisioningUpdates build
open "$PWD/.build/Build/Products/Release/Node Console.app"
