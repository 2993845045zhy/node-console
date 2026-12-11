"""Read and validate installation-local configuration."""
import getpass
import json
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

from .platform_tools import IS_WINDOWS, windows_task_name

DEFAULT_CONFIG = (Path(os.environ.get("LOCALAPPDATA", Path.home() / "AppData" / "Local")) / "NodeConsole" / "config.json"
                  if IS_WINDOWS else Path.home() / ".config" / "node-console" / "config.json")


def config_path():
    return Path(os.environ.get("NODE_CONFIG", DEFAULT_CONFIG)).expanduser()


def validated_url(value, *, tailnet_only=False):
    if not value:
        return ""
    parsed = urlsplit(value)
    # Only a simple HTTP(S) origin; credentials, fragments and paths are disallowed.
    if (parsed.scheme not in ("http", "https") or not parsed.hostname
            or parsed.username or parsed.password or parsed.query or parsed.fragment
            or parsed.path not in ("", "/")
            or not re.fullmatch(r"[A-Za-z0-9.-]+", parsed.hostname)):
        raise ValueError("Invalid HTTP(S) origin")
    if tailnet_only and (parsed.scheme != "https" or not parsed.hostname.endswith(".ts.net")):
        raise ValueError("public_url must be an HTTPS Tailscale hostname")
    if parsed.port is not None and not 1 <= parsed.port <= 65535:
        raise ValueError("Invalid URL port")
    return f"{parsed.scheme}://{parsed.netloc}"


def load_config():
    path = config_path()
    if not path.exists():
        raise RuntimeError(f"Run ./install.sh or python -m node_console.configure first ({path})")
    if not IS_WINDOWS and path.stat().st_mode & 0o077:
        raise RuntimeError(f"Configuration must be private (chmod 600 {path})")
    config = json.loads(path.read_text())
    if not isinstance(config.get("secret_key"), str) or len(config["secret_key"]) < 43:
        raise ValueError("Missing or weak session secret")
    if not str(config.get("password_hash", "")).startswith(("scrypt:", "pbkdf2:")):
        raise ValueError("Missing password hash")
    for key, default in (("port", 3000), ("metrics_port", 3021), ("model_port", 8080)):
        val = config.get(key, default)
        if type(val) is not int or not 1024 <= val <= 65535:
            raise ValueError(f"{key} must be an unprivileged TCP port")
        config[key] = val
    if len({config["port"], config["metrics_port"], config["model_port"]}) != 3:
        raise ValueError("Dashboard, telemetry and model ports must be distinct")
    config["public_url"] = validated_url(config.get("public_url"), tailnet_only=True)
    config["cockpit_url"] = validated_url(config.get("cockpit_url"))
    config["netdata_url"] = validated_url(config.get("netdata_url"))
    model_remote = config.get("model_remote_url", "")
    if model_remote:
        if not model_remote.endswith("/v1"):
            raise ValueError("model_remote_url must end in /v1")
        config["model_remote_url"] = validated_url(model_remote[:-3]) + "/v1"
    else:
        config["model_remote_url"] = ""
    config["ssh_user"] = config.get("ssh_user") or getpass.getuser()
    if not re.fullmatch(r"[a-zA-Z0-9_][a-zA-Z0-9_.@-]{0,79}", config["ssh_user"]):
        raise ValueError("Invalid SSH user")
    unit = config.get("model_unit") or ""
    if unit and (not re.fullmatch(r"[A-Za-z0-9_.@-]+\.service", unit)
                 or unit.startswith(("node-console-", "-"))):
        raise ValueError("model_unit must name an existing, dedicated user service")
    config["model_unit"] = unit
    task = config.get("windows_model_task") or ""
    if task:
        windows_task_name(task)
        if task.casefold().startswith("nodeconsole-"):
            raise ValueError("Select a dedicated model task, not a Node task")
    config["windows_model_task"] = task
    config["model_api_key"] = str(config.get("model_api_key") or "")
    config["strata_enabled"] = config.get("strata_enabled", False) is True
    mounts = config.get("mounts", [])
    if not isinstance(mounts, list) or not all(isinstance(x, str) and Path(x).is_absolute() for x in mounts):
        raise ValueError("mounts must be a list of absolute paths")
    config["mounts"] = mounts
    return config
