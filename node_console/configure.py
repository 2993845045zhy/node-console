"""Create installation-local credentials and settings, without storing plaintext passwords."""
import getpass
import json
import os
import secrets
import socket
import subprocess
import sys
from pathlib import Path
from werkzeug.security import generate_password_hash
from .config import config_path, load_config, validated_url
from .platform_tools import IS_WINDOWS, executable, protect_windows_config


def tailnet_url():
    try:
        result = subprocess.run([executable("tailscale"), "status", "--json"], text=True,
                                capture_output=True, timeout=4)
        info = json.loads(result.stdout)
        host = info.get("Self", {}).get("DNSName", "").rstrip(".")
        return validated_url("https://" + host, tailnet_only=True) if host else ""
    except (OSError, ValueError, subprocess.SubprocessError):
        return ""


def main():
    path = config_path()
    if path.exists():
        load_config()
        print(f"Existing configuration retained: {path}")
        return
    if not sys.stdin.isatty():
        raise SystemExit("Run the installer in an interactive terminal.")
    print("Node Console — local configuration")
    port = int(input("Dashboard port [3000]: ").strip() or "3000")
    default_url = tailnet_url()
    public_url = input(f"Tailscale HTTPS URL [{default_url or 'none'}]: ").strip() or default_url
    metrics_port = int(input("Internal telemetry port [3021]: ").strip() or "3021")
    model_port = int(input("Local model API port [8080]: ").strip() or "8080")
    model_unit = ""
    windows_model_task = ""
    if IS_WINDOWS:
        windows_model_task = input("Existing model scheduled task (or blank for read-only API status): ").strip()
    else:
        model_unit = input("Existing user model service (e.g. local-model.service), or blank: ").strip()
    user = input(f"SSH account [{getpass.getuser()}]: ").strip() or getpass.getuser()
    strata_enabled = input("Use Strata-specific configuration and inference monitoring? [y/N]: ").lower() == "y"
    while True:
        password = getpass.getpass("Choose a Node password (at least 12 characters): ")
        if len(password) >= 12 and password == getpass.getpass("Confirm password: "):
            break
        print("Passwords must match and contain at least 12 characters.")
    config = {
        "port": port, "metrics_port": metrics_port, "public_url": public_url,
        "ssh_user": user, "model_port": model_port,
        "model_unit": model_unit, "windows_model_task": windows_model_task, "model_remote_url": "", "model_api_key": "",
        "strata_enabled": strata_enabled, "cockpit_url": "", "netdata_url": "",
        "mounts": [], "password_hash": generate_password_hash(password),
        "secret_key": secrets.token_urlsafe(48),
    }
    if len({port, metrics_port, model_port}) != 3 or any(not 1024 <= v <= 65535 for v in (port,metrics_port,model_port)):
        raise SystemExit("Choose three distinct ports between 1024 and 65535.")
    for candidate in (port,metrics_port):
        try:
            with socket.socket() as sock:
                sock.bind(("127.0.0.1", candidate))
        except OSError:
            raise SystemExit(f"Port {candidate} is unavailable. Choose another port.")
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    protect_windows_config(path.parent)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w") as output:
        json.dump(config, output, indent=2)
        output.write("\n")
    try:
        load_config()
    except Exception:
        path.unlink()
        raise
    print(f"Configuration saved to {path}")


if __name__ == "__main__":
    main()
