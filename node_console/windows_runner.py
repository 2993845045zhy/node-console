"""Run a Node component as an interactive-user Windows scheduled task."""
import runpy
import sys
from .config import config_path

def main():
    component = sys.argv[1] if len(sys.argv) == 2 else ""
    if component not in ("metrics", "server"):
        raise SystemExit("Expected metrics or server")
    folder = config_path().parent / "logs"
    folder.mkdir(parents=True, exist_ok=True)
    with (folder / (component + ".log")).open("w", encoding="utf-8", buffering=1) as output:
        sys.stdout = sys.stderr = output
        runpy.run_module("node_console." + component, run_name="__main__")

if __name__ == "__main__":
    main()
