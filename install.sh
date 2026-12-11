#!/usr/bin/env bash
set -euo pipefail

# Run as the unprivileged workstation user. This installs only Node's user services.
if [[ "$(id -u)" == 0 ]]; then
  echo "Run as your regular workstation user, not root." >&2
  exit 1
fi
if [[ ! -x /usr/bin/systemctl ]]; then
  echo "A systemd-based Linux distribution is required." >&2
  exit 1
fi
if ! systemctl --user show-environment >/dev/null 2>&1; then
  echo "Start a logged-in systemd user session before installing." >&2
  exit 1
fi
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
project="$(pwd -P)"
python3 -m venv "$project/.venv"
"$project/.venv/bin/python" -m pip install -r "$project/requirements.txt"
"$project/.venv/bin/python" -m node_console.configure
"$project/.venv/bin/python" -m node_console.install_units
systemctl --user daemon-reload
systemctl --user enable --now node-console-metrics.service node-console.service
systemctl --user restart node-console-metrics.service node-console.service
"$project/.venv/bin/python" - <<'PY'
from node_console.config import load_config
cfg = load_config()
print("Local Node Console: http://127.0.0.1:" + str(cfg["port"]) + "/")
if cfg["public_url"]:
    print("Configured remote address: " + cfg["public_url"] + "/")
print("See docs/REMOTE.md for Tailscale Serve and Codex SSH.")
PY
