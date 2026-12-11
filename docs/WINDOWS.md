# Windows 10 / 11 主机部署

Node 的网页、访问控制和模型 API 适配器与 Ubuntu 版本共用代码。Windows 版本采集 Windows 本机 CPU、内存、磁盘盘符、网络、Tailscale 与可选 NVIDIA GPU 数据，使用任务计划程序维持后台运行。Linux 专有的 Cockpit、Netdata 不作为 Windows 的内置服务。

![Windows overview using simulated data](windows-overview.png)

*Windows 页面示意图使用模拟设备数据。*

## 安装

1. 安装 Python 3.10 或更高版本，建议使用 [Python 官方 Windows 安装包](https://www.python.org/downloads/windows/)。
2. 下载并解压 Node Console 源码，在普通用户 PowerShell 中进入目录。
3. 执行：

```powershell
.\install.ps1
```

如 PowerShell 的执行策略阻止脚本，请检查文件来源和当前执行策略，按组织的安全要求允许此脚本运行。安装程序提示设置端口、SSH 用户、可选模型任务及 Node 登录密码。

打开 http://127.0.0.1:3000/（如安装时选择了其他端口，请使用实际端口）。

安装创建两个当前用户的低权限开机登录任务：

- NodeConsole-Dashboard：Node 网页及 API。
- NodeConsole-Telemetry：独立硬件与连接数据采集。

任务在当前用户登录时启动。主机需保持开机、网络在线。如果用户退出登录或电脑进入睡眠，此模式的服务可能停止。

## Tailscale 私有网页访问

安装 [Windows 版 Tailscale](https://tailscale.com/docs/install/windows)，登录自己的 Tailnet。运行：

```powershell
tailscale status
tailscale ip -4
tailscale serve --bg 3000
tailscale serve status
```

按需以管理员身份配置 Serve，使用实际 Dashboard 端口。可能需要启用 Tailnet HTTPS 证书。将输出的 HTTPS 地址填入 Node 配置文件的 public_url 字段。

Windows 配置位置为 $env:LOCALAPPDATA\NodeConsole\config.json。安装时限制配置目录访问权限。重启任务应用变更：

```powershell
Stop-ScheduledTask -TaskName NodeConsole-Dashboard
Stop-ScheduledTask -TaskName NodeConsole-Telemetry
Start-ScheduledTask -TaskName NodeConsole-Telemetry
Start-ScheduledTask -TaskName NodeConsole-Dashboard
```

客户端登录 Tailscale，使用实际 HTTPS 地址访问 Node。不要关闭证书验证。参考 [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve)。

## SSH 远程开发

Windows 主机使用 Windows OpenSSH Server，通过其 Tailscale IPv4 地址连接。参照 [Microsoft OpenSSH Server 安装文档](https://learn.microsoft.com/en-us/windows-server/administration/openssh/openssh_install_firstuse) 安装并启用 sshd。需要管理员权限，可先确认 Windows 防火墙规则及 Tailnet 访问控制，再按需允许来自获授权 Tailnet 设备的 SSH 连接。

建议使用专门的普通 Windows 本地开发账号及 SSH 公钥认证。将 Linux 文档中的 ubuntu-dev 替换为 windows-dev，User 替换为实际 Windows 登录账户。Node 的远程开发页面提供动态 SSH 配置。

```sshconfig
Host windows-dev
    HostName YOUR_TAILSCALE_IPV4
    User YOUR_WINDOWS_USER
    Port 22
    ServerAliveInterval 30
    ServerAliveCountMax 3
```

在客户端连接并验证远端运行环境：

```bash
ssh windows-dev
```

在 Windows 的远程 PowerShell 中确认 Codex 已安装、完成登录、且在 PATH 中：

```powershell
whoami
Get-Command codex
codex --version
```

客户端可按 [OpenAI 远程连接文档](https://learn.chatgpt.com/docs/remote-connections) 在 ChatGPT 桌面端尝试添加 windows-dev。如果当前桌面端的 SSH app-server 无法识别 Windows 宿主，仍可以通过 SSH 终端运行 Windows Codex CLI。Windows 上还有两条可选路径：

- 已登录的 Windows ChatGPT 桌面端：按官方 Remote Control 流程配对其他设备，查看和继续工作。
- WSL2 Ubuntu：对 Linux 项目和 Codex SSH 需求，使用 OpenAI 文档明确支持的远程 Linux 环境。安装 [WSL2](https://learn.microsoft.com/windows/wsl/install)，在对应 Linux 环境完成 Codex、SSH 和网络配置，不复用 Windows 端的模型或 Node 端口。

Windows 原生 SSH 桌面端工作区的兼容性取决于客户端、远端 Codex 版本及登录 shell。Node 不依赖该功能才能正常展示或监控 Windows 主机。

## 本地模型

启动你选用的 Windows 模型软件，例如 Ollama、llama.cpp 或 Windows 版 Strata。保持 API 监听在回环地址，配置 model_port。模型由普通应用或已有 Windows 服务启动时，Node 可以监控 API 状态和返回的模型列表。

如果希望网页执行启动、停止和重启，可在 Windows 任务计划程序中创建独立的用户级模型任务，例如 LocalModel：

- 使用普通用户运行，无需以最高权限运行。
- 操作直接启动模型的可执行程序及其参数（使用实际路径，配置回环监听）。
- 禁止启动多个实例，模型任务的生命周期应与推理进程一致。
- 使用 Node 安装用户创建任务，确保该用户能管理它。

将模型任务名称填入 windows_model_task 字段，再重启 Node 两项任务。Node 通过固定任务名称及启停操作调用任务计划程序，不会控制未指定的任务。若配置 Strata API，启用 strata_enabled。模型配置及 SSH 隧道的其他说明见 [MODELS.md](MODELS.md)。

## 维护

查看任务与日志：

```powershell
Get-ScheduledTask -TaskName "NodeConsole-*"
Get-Content "$env:LOCALAPPDATA\NodeConsole\logs\server.log" -Tail 50
Get-Content "$env:LOCALAPPDATA\NodeConsole\logs\metrics.log" -Tail 50
```

升级时在源码目录重新运行 install.ps1，现有配置会保留。需要卸载时，仅取消注册 Node 的两个任务：

```powershell
Stop-ScheduledTask -TaskName NodeConsole-Dashboard
Stop-ScheduledTask -TaskName NodeConsole-Telemetry
Unregister-ScheduledTask -TaskName NodeConsole-Dashboard -Confirm
Unregister-ScheduledTask -TaskName NodeConsole-Telemetry -Confirm
```

按需备份并清理 Node 的源码目录、配置和专属 Tailscale Serve 转发。

## 验证状态

Windows 平台适配器和安装脚本已纳入项目，真实 Windows 环境的安装、任务权限和 Codex SSH 工作区接入仍需要在 Windows 主机上验收。仓库提供 Windows/Ubuntu CI 测试任务。
