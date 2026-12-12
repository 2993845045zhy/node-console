# Node Console

把一台普通 Ubuntu 或 Windows PC 变成自己的工作站控制中心。保留桌面和原来的开发工具，用浏览器查看本机资源、管理用户级服务，再通过 Tailscale 和 Codex SSH 在其他电脑上开发。

Node is a private workstation dashboard for Linux and Windows with live resource metrics, local model service controls, and remote development connection information.

![Node Console overview](docs/overview.png)

*演示截图使用虚构设备与资源数据。*

[查看服务管理截图](docs/services.png)

## 功能 / Features

- **总览**：自动识别主机、CPU、NVIDIA GPU、内存、根分区及连接状态。
- **监控中心**：CPU 线程、温度、显存、功耗、RAM、磁盘、网络和最近 15 分钟趋势，可选 Strata 原生推理监控。
- **硬件与存储**：硬件信息、磁盘容量和挂载点。
- **服务管理**：启停、重启已配置的本地模型用户服务及 Node 遥测服务，同时查看 Netdata、Cockpit 和 Tailscale 状态。
- **Strata**：可选的原生模型参数和推理监控。其他兼容 OpenAI API 的模型服务可使用主机监控及服务控制。
- **远程开发**：Tailscale 地址、SSH 命令、SSH config 复制、Codex 桌面端连接入口、模型 API 地址。
- **[Mac 桌面小组件](#macos-桌面小组件)** 在桌面或通知中心查看工作站状态，点按即可打开控制台。

## 快速安装 / Quick start

目标环境为 Ubuntu 22.04/24.04、类似的 systemd Linux 或 Windows 10/11，Python 3.10+。NVIDIA GPU、Tailscale、Netdata、Cockpit 和 Strata 均为可选组件。请以日常开发用户运行。

### Linux / Ubuntu

```bash
sudo apt update
sudo apt install python3 python3-venv git
cd node-console
./install.sh
```

安装程序创建虚拟环境、提示选择端口与登录密码、安装并启动两个 systemd 用户服务。打开 [http://127.0.0.1:3000/](http://127.0.0.1:3000/) 并登录。安装时选择了不同端口，请使用实际端口。

### Windows
在 Windows 安装 Python 3.10+，将源码解压到固定位置，在 PowerShell 中运行安装脚本。

```powershell
.\install.ps1
```

使用当前用户的任务计划程序启动后台服务，详见 [Windows 部署指南](docs/WINDOWS.md)。Windows 原生主机安装尚待实机验收，项目提供跨平台 CI。

| 需求 | 指南 |
|---|---|
| Windows 主机安装与维护 | [Windows 服务器](docs/WINDOWS.md) |
| 从 Mac、Windows、手机或平板访问控制台 | [Tailscale 私有访问](docs/REMOTE.md#tailscale-私有访问) |
| 另一台电脑的 Codex 直接编辑服务器项目 | [Codex SSH](docs/REMOTE.md#codex-ssh-远程开发) |
| 接入 llama.cpp、Ollama 或 Strata | [本地模型](docs/MODELS.md) |
| 修改配置、排查故障、升级和卸载 | [维护指南](docs/OPERATIONS.md) |

## macOS 桌面小组件

![Node 工作站小号和中号的深浅色设计预览，使用示例数据](macos/NodeWidget/Design-Preview.png)

小号并排显示 CPU 和 GPU 占用率，中号还显示内存、磁盘和 GPU 温度。两种尺寸都能查看工作站连接状态、模型状态和采样时间。

在运行 macOS 14 或更高版本的 Mac 上，用 Xcode 构建配套应用和 WidgetKit 扩展。可以先用演示模式预览，再填入 Linux 或 Windows 工作站的 Node HTTPS 地址。

[查看小组件源码](macos/NodeWidget/) · [构建与安装](macos/NodeWidget/README.md#在-mac-上构建) · [通过 Tailscale 连接](docs/REMOTE.md)

## Architecture

```mermaid
flowchart LR
  Client["Browser / Codex desktop"] --> TS["Tailscale private network"]
  Widget["macOS WidgetKit"] -->|HTTPS| Serve
  TS -->|HTTPS Serve| Node["Node dashboard · loopback"]
  TS -->|SSH| Dev["Linux user · project files · Codex CLI"]
  Node -->|local HTTP| Telemetry["Read-only telemetry · loopback"]
  Telemetry --> System["CPU / GPU / RAM / disks / Tailscale"]
  Node -->|fixed user services| SD["systemd / Task Scheduler"]
  Node -->|optional Strata API| Model["Local model · loopback"]
  Dev --> Model
```

Node 默认监听回环地址，登录密码采用加盐哈希。远程访问由 Tailscale Serve 提供 HTTPS。浏览器接口要求登录，同源 JSON 写入只接受固定服务 ID 和操作。系统服务默认只读。Linux 通过 systemd 管理，Windows 通过任务计划程序管理。

## Repository

- static/app.js、static/app.css — 前端与 Strata UI 集成。
- node_console/server.py — 登录、API、服务管理和 Strata 适配。
- node_console/metrics.py — 独立只读遥测，可选 Netdata 历史数据。
- macos/NodeWidget/ — macOS 配套应用、WidgetKit 扩展和 Xcode 工程。
- install.sh / install.ps1 — Linux / Windows 普通用户安装。
- config.example.json — 配置字段示意，由安装程序生成安装专用配置。
- tests/ — 身份验证、同源校验和服务控制范围测试。

## License

Node Console 按 [GPL-3.0](LICENSE) 分发。部分 UI 来自 Strata（MIT）、Outfit（SIL OFL）和 KaTeX（MIT），相关许可见 [licenses](licenses/) 和 [THIRD_PARTY.md](THIRD_PARTY.md)。本项目与 Tailscale、OpenAI、Homepage 以及 Strata 的上游项目没有官方隶属关系。
