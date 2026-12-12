#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
app=${1:-"/Applications/Node Console.app"}
id=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Contents/Info.plist")
[[ "$id" =~ ^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$ ]] || exit 1
folder="$HOME/Library/Application Scripts/$id"
mkdir -p "$folder"
install -m 700 Scripts/node-tail-ping "$folder/node-tail-ping"
echo "已安装 Tailscale 链路检测脚本。请在 Node 工作站打开「网络与 SSH」。"
