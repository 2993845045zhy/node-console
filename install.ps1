$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
$project = (Get-Location).Path

function Assert-ExitCode {
    if ($LASTEXITCODE -ne 0) { throw "Command failed with exit code $LASTEXITCODE" }
}

if (Get-Command py.exe -ErrorAction SilentlyContinue) {
    & py.exe -3 -m venv "$project\.venv"
} else {
    & python.exe -m venv "$project\.venv"
}
Assert-ExitCode
$python = "$project\.venv\Scripts\python.exe"
$pythonw = "$project\.venv\Scripts\pythonw.exe"
& $python -m pip install -r "$project\requirements.txt"
Assert-ExitCode
& $python -m node_console.configure
Assert-ExitCode

# Tasks run with the current account, at logon, without administrative elevation.
$identity = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $identity
$principal = New-ScheduledTaskPrincipal -UserId $identity -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
$tasks = @(
    @{ Name = "NodeConsole-Telemetry"; Component = "metrics" },
    @{ Name = "NodeConsole-Dashboard"; Component = "server" }
)
foreach ($entry in $tasks) {
    $name = $entry.Name
    $existing = Get-ScheduledTask -TaskPath "\" -TaskName $name -ErrorAction SilentlyContinue
    if ($existing -and $existing.State -eq "Running") {
        Stop-ScheduledTask -TaskPath "\" -TaskName $name
    }
    $action = New-ScheduledTaskAction -Execute $pythonw -Argument ("-m node_console.windows_runner " + $entry.Component) -WorkingDirectory $project
    Register-ScheduledTask -TaskPath "\" -TaskName $name -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
    Start-ScheduledTask -TaskPath "\" -TaskName $name
}
& $python -c "from node_console.config import load_config; c=load_config(); print('Node Console: http://127.0.0.1:'+str(c['port'])+'/')"
Assert-ExitCode
Write-Host "See docs/WINDOWS.md for Tailscale Serve, OpenSSH, and the model task."
