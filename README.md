<p align="center">
  <img src="macos/NodeWidget/App/Assets.xcassets/AppIcon.appiconset/icon_256@1x.png" alt="Node 三层工作站图标" width="112" height="112">
</p>

<h1 align="center">Node Console</h1>

<p align="center">
  <strong>让日常使用的 Ubuntu 或 Windows 电脑，也能做你的远程开发工作站。</strong>
  <br>
  在浏览器里看负载、管理本地模型，用 Codex 通过 SSH 直接编辑主机上的项目。
</p>

<p align="center">
  <a href="#快速安装">快速安装</a> ·
  <a href="docs/REMOTE.md">远程访问</a> ·
  <a href="docs/MODELS.md">本地模型</a> ·
  <a href="macos/NodeWidget/README.md">Mac 小组件</a> ·
  <a href="docs/OPERATIONS.md">维护指南</a>
</p>

![Node 工作站总览，展示主机硬件、服务状态和常用操作。图中为演示数据。](docs/overview.png)

## 在一台工作站上完成开发和推理

Node 在主机上运行网页控制台和遥测服务，保留现有桌面与开发环境。只想在本机查看资源时，装好控制台就能用。需要远程办公时，再接入 Tailscale 和 SSH。

| 想做什么 | 在哪里操作 |
| --- | --- |
| 判断机器还能不能再跑一个任务 | **监控中心**查看 CPU 线程、内存、显存、GPU 温度和功耗，以及最近 15 分钟的变化。 |
| 查看硬盘空间和设备配置 | **硬件与存储**列出处理器、显卡、内存和磁盘用量。 |
| 开发前腾出显存 | **服务管理**可以停止、启动或重启已配置的模型服务，也能查看 Tailscale 状态。 |
| 从另一台电脑打开项目 | **远程开发**提供主机地址、SSH 命令和可复制的 SSH 配置。代码和运行环境都留在工作站上。 |

[查看服务管理界面](docs/services.png) · [查看 Windows 总览](docs/windows-overview.png)

## 快速安装

在**存放项目、运行模型的主机**上选择一种安装方式。需要 Python 3.10 或更高版本。NVIDIA 显卡、模型引擎、Tailscale、Netdata 和 Cockpit 都是可选项。

### Ubuntu

适用于 Ubuntu 22.04、24.04 及具备 systemd 用户会话的兼容环境。请在日常开发账户的终端里运行，只有安装系统依赖时需要 `sudo`。

```bash
sudo apt update
sudo apt install -y git python3 python3-venv
git clone https://github.com/2993845045zhy/node-console.git
cd node-console
./install.sh
```

脚本会创建 Python 虚拟环境，并启动 `node-console.service` 和 `node-console-metrics.service` 两个用户服务。

### Windows

在 Windows 10 或 11 上安装 Python 和 Git，打开普通用户 PowerShell，进入准备长期保留源码的目录。

```powershell
git clone https://github.com/2993845045zhy/node-console.git
Set-Location node-console
.\install.ps1
```

也可以[下载源码 ZIP](https://github.com/2993845045zhy/node-console/archive/refs/heads/main.zip)，解压后在项目根目录执行 `.\install.ps1`。安装脚本通过任务计划程序在当前用户登录时启动服务。完整部署仍需 Windows 实机验证，详见 [Windows 指南](docs/WINDOWS.md)。

### 首次登录

1. 按安装提示设置至少 12 个字符的 Node 密码。默认端口分别为控制台 `3000`、内部遥测 `3021`、本地模型 API `8080`。三个端口不能重复。控制台和遥测端口须空闲，已有模型的 API 端口填实际值。
2. 暂时没有模型服务，可以留空服务名或任务名，Strata 选项保留默认值。
3. 在主机浏览器打开 [http://127.0.0.1:3000/](http://127.0.0.1:3000/)，输入刚设置的密码。若修改了控制台端口，请使用安装结束时显示的地址。

## 从另一台设备访问

`127.0.0.1` 指向正在使用的设备。在 Mac、手机或平板上，请访问工作站的私有 HTTPS 地址。

| 用途 | Ubuntu 主机 | Windows 主机 |
| --- | --- | --- |
| 用浏览器或 Mac 小组件查看控制台 | [配置 Tailscale Serve](docs/REMOTE.md#tailscale-私有访问) | [配置私有 HTTPS](docs/WINDOWS.md#tailscale-私有网页访问) |
| 用 Codex 直接修改远程项目 | [配置 SSH 和 Codex](docs/REMOTE.md#codex-ssh-远程开发) | [配置 OpenSSH](docs/WINDOWS.md#ssh-远程开发) |
| 监控或启停本地模型 | [接入 llama.cpp、Ollama 或 Strata](docs/MODELS.md) | [绑定模型任务](docs/WINDOWS.md#本地模型) |

**网页和 SSH 分别连接。** 如果能用 SSH 登录却打不开控制台，先在主机上确认网页正常，再检查 Tailscale Serve 显示的 HTTPS 地址是否与 Node 配置中的 `public_url` 一致。参见[连通性排查](docs/REMOTE.md#连通性排查)。

## macOS 桌面小组件

<p align="center">
  <img src="macos/NodeWidget/Design-Preview.png" width="680" alt="Node 工作站小号和中号小组件的深浅色设计预览，使用示例数据">
</p>

小号并排显示 CPU 和 GPU 用量，中号增加内存、磁盘和 GPU 温度。点按已连接的小组件即可打开控制台。

Mac 配套应用还可以对照两端的上传与下载速率，查看 SSH 响应时间、断联次数和中断时长。安装可选的检测脚本后，还能看到 Tailscale 往返延迟，以及当前使用直连、DERP 中继还是节点中继。

需要 macOS 14 或更高版本和 Xcode。可以先用演示模式预览，再连接工作站。

[构建与安装](macos/NodeWidget/README.md#在-mac-上构建) · [网络与 SSH 面板](macos/NodeWidget/README.md#网络与-ssh) · [Tailscale 检测脚本](macos/NodeWidget/README.md#tailscale-链路)

## 运行与维护

控制台和遥测服务默认监听本机回环地址。远程访问使用 Tailscale Serve 提供的私有 HTTPS 地址。控制台只允许操作预先配置的服务，系统服务默认只读。Node 不附带模型权重或推理引擎。

[配置与日志](docs/OPERATIONS.md) · [修改密码](docs/OPERATIONS.md#修改密码) · [升级](docs/OPERATIONS.md#升级) · [卸载](docs/OPERATIONS.md#卸载) · [Windows 维护](docs/WINDOWS.md#维护)

<details>
<summary>架构和源码目录</summary>

```mermaid
flowchart LR
  Client["浏览器 · Mac 客户端"] -->|HTTPS| Serve["Tailscale Serve"]
  Serve --> Web["Node 控制台"]
  Web --> Metrics["只读遥测"]
  Metrics --> Host["硬件 · 网络 · Tailscale"]
  Web --> Services["systemd 用户服务 · Windows 计划任务"]
  Web --> Models["本地模型 API"]
  Codex["Codex 客户端"] -->|SSH| Project["远程项目与开发环境"]
```

| 路径 | 内容 |
| --- | --- |
| [static/](static/) | 网页界面和 Strata 集成 |
| [node_console/server.py](node_console/server.py) | 登录、API 与服务管理 |
| [node_console/metrics.py](node_console/metrics.py) | 主机遥测与历史数据 |
| [macos/NodeWidget/](macos/NodeWidget/) | SwiftUI 配套应用、WidgetKit 扩展和检测脚本 |
| [config.example.json](config.example.json) | 配置字段示例 |
| [tests/](tests/) · [Mac 测试](macos/NodeWidget/Tests/) | 服务端和客户端测试 |

</details>

## 许可证

Node Console 使用 [GPL-3.0](LICENSE)。Strata、Outfit 和 KaTeX 的许可与来源见[第三方声明](THIRD_PARTY.md)。本项目独立开发，与 Tailscale、OpenAI、Homepage 和 Strata 上游项目无官方隶属关系。
