"""Platform adapters. Windows uses Task Scheduler; Linux uses systemd."""
import csv
import os
import re
import shutil
import subprocess
from pathlib import Path

IS_WINDOWS = os.name == "nt"
NO_WINDOW = getattr(subprocess,"CREATE_NO_WINDOW",0) if IS_WINDOWS else 0
WINDOWS_DASHBOARD = "NodeConsole-Dashboard"
WINDOWS_METRICS = "NodeConsole-Telemetry"


def executable(name):
    found = shutil.which(name)
    if found:
        return found
    if IS_WINDOWS:
        roots = {
            "tailscale": Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "Tailscale" / "tailscale.exe",
            "nvidia-smi": Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "NVIDIA Corporation" / "NVSMI" / "nvidia-smi.exe",
        }
        candidate = roots.get(name)
        if candidate and candidate.is_file():
            return str(candidate)
    return name


def command(argv, timeout=4):
    try:
        result = subprocess.run(argv, capture_output=True, text=True, timeout=timeout, check=False, creationflags=NO_WINDOW)
        return result.stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return ""


def windows_task_name(name):
    if not isinstance(name, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_. -]{0,79}", name):
        raise ValueError("Use a simple root-level Windows scheduled task name")
    return name


def windows_task_info(name):
    """Query a root-level task without interpolating user data into PowerShell."""
    windows_task_name(name)
    script = (
        "$ErrorActionPreference='Stop'; "
        "$task=Get-ScheduledTask -TaskPath '\\' -TaskName $env:NODE_QUERY_TASK; "
        "$info=Get-ScheduledTaskInfo -TaskPath '\\' -TaskName $env:NODE_QUERY_TASK; "
        "Write-Output ($task.State.ToString() + '|' + $info.LastRunTime.ToUniversalTime().Ticks)"
    )
    try:
        result = subprocess.run(
            ["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", script],
            env={**os.environ, "NODE_QUERY_TASK": name}, capture_output=True,
            text=True, timeout=8, check=False, creationflags=NO_WINDOW,
        )
        if result.returncode:
            return "unconfigured", ""
        state, _, instance = result.stdout.strip().partition("|")
        return {"Running": "active", "Ready": "inactive", "Disabled": "unconfigured"}.get(state, "unknown"), instance
    except (OSError, subprocess.SubprocessError):
        return "unknown", ""


def windows_task_action(name, action):
    """Control only the installation-selected task, with fixed verb arguments."""
    import time

    windows_task_name(name)
    if action not in ("start", "stop", "restart"):
        return False
    def run(verb):
        try:
            return subprocess.run(["schtasks.exe", verb, "/TN", "\\" + name],
                                  capture_output=True, timeout=8, check=False, creationflags=NO_WINDOW).returncode == 0
        except (OSError, subprocess.SubprocessError):
            return False
    if action == "start":
        return run("/Run")
    if not run("/End"):
        return False
    if action == "stop":
        return True
    for _ in range(12):
        if windows_task_info(name)[0] != "active":
            return run("/Run")
        time.sleep(.3)
    return False


def windows_service_state(name):
    import psutil
    try:
        status = psutil.win_service_get(name).status()
        return {"running": "active", "stopped": "inactive", "start_pending": "activating",
                "stop_pending": "deactivating"}.get(status, "unknown")
    except (OSError, psutil.Error):
        return "unconfigured"


def protect_windows_config(directory):
    """Restrict the dedicated configuration folder to the user, SYSTEM and administrators."""
    if not IS_WINDOWS:
        return
    output = command(["whoami.exe", "/user", "/fo", "csv", "/nh"])
    rows = list(csv.reader(output.splitlines()))
    sid = next((value for row in rows for value in row if re.fullmatch(r"S-1-[0-9-]+", value)), "")
    if not sid:
        raise RuntimeError("Unable to identify the current Windows account SID")
    result = subprocess.run(
        ["icacls.exe", str(directory), "/inheritance:r", "/grant:r",
         f"*{sid}:(OI)(CI)F", "*S-1-5-18:(OI)(CI)F", "*S-1-5-32-544:(OI)(CI)F"],
        capture_output=True, timeout=15, check=False,
    )
    if result.returncode:
        raise RuntimeError("Unable to protect the private Windows configuration folder")
