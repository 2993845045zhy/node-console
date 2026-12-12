<p align="center">
  <img src="App/Assets.xcassets/AppIcon.appiconset/icon_256@1x.png" width="96" height="96" alt="Node 工作站图标">
</p>

<h1 align="center">Node 工作站 · macOS 小组件</h1>

<p align="center">
  <a href="../../README.md">返回项目首页</a> ·
  <a href="#在-mac-上构建">安装</a> ·
  <a href="#连接与刷新">自动登录</a> ·
  <a href="#网络与-ssh">网络监测</a>
</p>

![小号和中号的深浅色设计预览，使用示例数据](Design-Preview.png)

Node 的 macOS 桌面与通知中心小组件沿用网页监控中心的布局。小号并排展示 CPU 和 GPU 占用率，缺少读数时由内存或磁盘补位。中号固定展示 CPU、GPU、内存和磁盘，底部可查看模型状态和 GPU 温度。细条表示本次采样的占用率。缺失的数值用横线表示。

点按已连接的小组件可打开 Node 网站。点按待连接、演示或需登录的小组件可打开配套应用。

## 在 Mac 上构建

需要 macOS 14 Sonoma 或更高版本、带 macOS 14 或更新 SDK 的 Xcode，以及可用于本地签名的 Apple Developer 团队。

1. 下载或克隆 [Node Console](https://github.com/2993845045zhy/node-console)，在 Xcode 中打开 `macos/NodeWidget/NodeWidget.xcodeproj`。
2. 在 **Node Console** 和 **NodeConsoleWidget** 两个 target 的 **Signing & Capabilities** 里选择同一个 Team。项目会用团队 ID 生成共享组 `<TeamID>.nodeconsole.widgets`。若 bundle ID 已被占用，可在项目的 Build Settings 中修改 `NODE_BUNDLE_ID`。
3. 选择 **Node Console** scheme 和 **My Mac**，然后按 ⌘R 运行。
4. 在配套应用输入 Node 网站的 HTTPS 地址及现有 Node 登录密码，点击 **连接**。支持独立版 Node Console 的密码登录，以及现有 Homepage 版 Node 的密码登录。首次使用也可先打开 **演示** 查看示例数据。
5. 在配套应用中切换小号和中号预览。在桌面右键选择 **编辑小组件**，搜索 **Node 工作站**，拖入需要的尺寸。

知道 Team ID 时，也可以在仓库根目录运行以下命令。将 `YOUR_TEAM_ID` 换成自己的团队 ID。

```bash
cd macos/NodeWidget
./build.sh YOUR_TEAM_ID
```

图库未显示时，可从 Xcode 的 **Products** 打开 Node Console.app 的 Finder 位置，将该应用复制到 **Applications** 后打开，再进入图库。

## 连接与刷新

![配套应用连接后的设计预览，使用示例地址和数据](Companion-Preview.png)

- 首次连接成功后，应用会记住工作站。再次打开时自动连接，优先使用现有会话，会话过期后使用钥匙串中的密码重新登录。浏览器与配套应用各自管理登录状态。
- 右上角的 **… → 编辑连接** 可以更新密码。同一地址可以留空密码，切换主机或端口必须输入新凭据。
- **暂停同步** 会停止后续刷新，保留凭据。点击 **恢复同步** 即可重连。**忘记工作站** 会在确认后移除地址、凭据和缓存。
- 从旧版升级时，请保留原签名团队、应用标识和共享组。若旧版已执行过“断开连接”，或服务器不再接受已存密码，需要重新登录一次。
- 使用 Node 正式的 HTTPS 地址，例如 Tailscale Serve 提供的域名。通过 Tailscale 访问时，Mac 也需要连接对应 Tailnet。
- 登录密码及会话 Cookie 保存在 macOS 钥匙串。应用组共享连接地址和最近一次的指标摘要，使用相同签名团队时小组件可以在配套应用关闭后请求刷新。
- 小组件每次成功读取现有 Node 的遥测接口，向 WidgetKit 请求约 15 分钟后刷新。系统会根据运行条件调度。配套应用中的 **刷新** 可以主动重新读取。
- 网络暂时不可用时保留上次成功的摘要，并标明历史数据。网络恢复后可直接重试。
- 两种尺寸都支持深浅配色。系统切换至单色或着色模式时，仍可根据文字识别连接状态。

标题和主读数使用网页的 Outfit Black，英文标签和单位使用 Outfit Medium。两个字重由仓库中的 Outfit 可变字体生成，授权见 [OFL.txt](Shared/Fonts/OFL.txt)。中文使用系统字体。硬件与状态图标来自网页的 Strata SVG 图标集，授权见 [Strata-MIT.txt](Shared/Strata-MIT.txt)。配套应用和小组件扩展均已包含这些资源。

Apple 的 [App Groups 共享容器](https://developer.apple.com/documentation/BundleResources/Entitlements/com.apple.security.application-groups)和 [WidgetKit 刷新机制](https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date/)。

## 网络与 SSH

![网络与 SSH 面板设计预览，使用示例数据](Network-Preview.png)

开启应用底部的监测开关后，可以并排查看两端的下载和上传速率。Mac 每 2 秒计算一次本机启用的 en 系列网卡流量，并显示系统当前网络路径。工作站每 10 秒左右通过已登录的 HTTPS 接口读取服务器网卡流量及 Tailscale 运行状态。Mac 的采样数据不会上传。

这些读数是整台设备正在传输的数据量，不能用来推断宽带上限或 SSH 独占流量。0 B/s 表示本次未观测到流量，横线表示数据缺失、过期或网卡刚切换。工作站遥测请求失败时，本机和 SSH 检测继续运行。工作站旁的 Tailscale 在线状态来自服务器报告，实际连接路径由 Mac 单独检测。

### Tailscale 链路

在 Mac 上安装并登录 Tailscale。要显示直连、DERP 区域或节点中继以及实际往返延迟，请在 `macos/NodeWidget` 目录检查并安装可选的用户脚本。它通过 macOS 的 NSUserUnixTask 在应用沙盒外调用本机 Tailscale CLI，不需要管理员权限。仅在开启「网络与 SSH」时运行。

```bash
./install-tail-probe.sh "/Applications/Node Console.app"
```

如果应用在其他位置，请传入实际路径。脚本装到当前用户的 `~/Library/Application Scripts/<应用标识>/node-tail-ping`，删除该文件即可卸载。未安装时其余功能不受影响。CLI 支持标准 Tailscale.app 及常用 Homebrew 安装路径。

应用优先使用当前工作站的 .ts.net 名称或 Tailscale IPv4，否则从登录后的遥测读取工作站的 Tailscale IPv4。每轮最多探测两次，使用最后一次成功响应，避免把初次中继误判为持续中继。探测本身可能促成直连。均值只包含本次打开面板以来最近 10 轮成功响应，休眠或关闭监测时重置。未收到响应时不推断路径，也不计为 SSH 断联。

### SSH 连接质量

在配套应用的工作站页面开启 **网络与 SSH**。保持窗口打开，应用每 30 秒从 Mac 连接当前控制台主机的 TCP 22 端口，等待 SSH 服务标识，5 秒超时。检测不发送账号或密码，也不会建立登录会话。服务端可能记录这些未登录连接。如果控制台使用代理，或 SSH 位于另一台主机或端口，结果无法代表实际 SSH 目标。

- 最近和平均响应时间包含地址解析、建连及等待服务标识的时间，平均值只计算成功样本。成功率按成功样本占全部样本的比例计算。
- 统计最近 24 小时内从成功到失败的次数。连续失败只算一次，首次检测就失败不算断联。中断时长从失败样本估算到恢复或最后一次检测。两次采样之间的短暂断线可能漏记。
- 时间线每格代表一分钟。橙色表示至少一次失败，灰色表示没有检测。暂停、退出和休眠造成的采样空档不计入时长。
- 统计只保存在 Mac 本地，按主机区分。关闭开关会停止采样，忘记工作站会移除历史记录。检测不跟踪现有 SSH 终端会话，失败也可能由 SSH 服务停机或访问策略引起。

## 验证

在 Xcode 选择 **Node Console** scheme，打开 `App/NodeCompanion.swift` 的 Canvas，可以用原生 SwiftUI 查看两种尺寸和深浅配色，核对正常读数、0%、100%、历史数据和没有 GPU 的工作站。随包的设计预览图使用示例数据。

GitHub Actions 在 macOS 上执行无签名构建，检查配套应用和扩展是否能一起编译。签名、钥匙串共享和桌面显示需要在自己的 Mac 上验证。
