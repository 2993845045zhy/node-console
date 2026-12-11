"""Install predictable user-scoped systemd service files."""
import os
import sys
from pathlib import Path
from .config import config_path


def quote(value):
    value = str(value)
    if any(c in value for c in ("\n", "\r", "\0")):
        raise ValueError("Unsupported systemd path")
    return '"' + value.replace("\\", "\\\\").replace('"', '\\"').replace("%", "%%").replace("$", "$$") + '"'


def main():
    project = Path(__file__).resolve().parent.parent
    # Do not resolve the executable symlink; the virtual environment relies on it.
    python = Path(sys.executable).absolute()
    location = Path.home() / ".config" / "systemd" / "user"
    location.mkdir(parents=True, exist_ok=True)
    for name, module, description in (
        ("node-console-metrics.service", "node_console.metrics", "Node Console telemetry"),
        ("node-console.service", "node_console.server", "Node Console dashboard"),
    ):
        unit = location / name
        content = f"""[Unit]
Description={description}
After=network.target

[Service]
Type=simple
WorkingDirectory={quote(project)}
Environment={quote('NODE_CONFIG=' + str(config_path()))}
ExecStart={quote(python)} -m {module}
Restart=on-failure
RestartSec=4
NoNewPrivileges=true
UMask=0077
Nice=5

[Install]
WantedBy=default.target
"""
        # Only these project-owned names are updated.
        temp = unit.with_suffix(".tmp")
        temp.write_text(content)
        os.chmod(temp, 0o600)
        temp.replace(unit)
        print(f"Installed {unit}")


if __name__ == "__main__":
    main()
