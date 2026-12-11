# 远程访问与 Codex SSH

以下安装命令适用于 Linux。Windows 主机请参考 [Windows 部署指南](WINDOWS.md)。

## Tailscale 私有访问

在 Ubuntu 服务器和客户端安装 [Tailscale](https://tailscale.com/docs/install/linux)，使用同一账户或获授权的 Tailnet。服务器保持开机、在线。

在服务器上查看实际网络信息：

```bash
tailscale status
tailscale ip -4
tailscale netcheck
```

先确认 Node 本机可登录，再使用 Tailscale Serve 提供私有 HTTPS。将端口替换为安装 Node 时选择的端口。已有 Serve 配置时，先检查是否存在冲突。

```bash
tailscale serve status
sudo tailscale serve --bg 3000
tailscale serve status
```

首次配置可能要求在 Tailscale 管理控制台启用 HTTPS 证书。记下 Serve 显示的 HTTPS URL，并写入 Node 配置的 public_url 字段，然后重启两个用户服务。

```bash
nano ~/.config/node-console/config.json
systemctl --user restart node-console.service node-console-metrics.service
```

客户端连接 Tailscale，使用浏览器访问该 HTTPS URL 并登录 Node。参考 [Tailscale Serve 文档](https://tailscale.com/docs/reference/tailscale-cli/serve)。

## Codex SSH 远程开发

先在 Ubuntu 的普通开发账户安装并登录 Codex CLI，参考 [OpenAI 官方开发机指南](https://learn.chatgpt.com/docs/environments/dev-box)。在 Linux 登录 shell 中确认：

```bash
whoami
command -v codex
codex --version
```

启用 Tailscale SSH（需要 Tailnet 的访问控制策略允许指定身份登录指定 Linux 用户）：

```bash
sudo tailscale set --ssh
tailscale ip -4
```

参考 [Tailscale SSH 官方文档](https://tailscale.com/docs/features/tailscale-ssh)。也可以使用已配置的标准 OpenSSH 服务。

在客户端 Mac 或 Windows 的 OpenSSH 配置中添加主机别名。Node 远程开发页面提供实际参数的一键复制。

```sshconfig
Host ubuntu-dev
    HostName YOUR_TAILSCALE_IPV4
    User YOUR_LINUX_USER
    Port 22
    ServerAliveInterval 30
    ServerAliveCountMax 3
```

保留已有 SSH 配置，实际连接并完成必要的身份验证：

```bash
ssh ubuntu-dev
```

确认 Codex CLI 在远端登录 shell 的 PATH 中可见。在客户端 ChatGPT 桌面端的 Codex 打开 **Settings → Connections → SSH**，添加 ubuntu-dev，选择 Ubuntu 上的实际项目目录。支持情况以 [OpenAI 远程连接指南](https://learn.chatgpt.com/docs/remote-connections) 为准。

若需要继续已有的 CLI 会话，先确认没有其他实例正在处理同一会话。在 SSH 终端进入对应项目目录：

```bash
cd /path/to/project
codex resume SESSION_ID
```

## 连通性排查

```bash
tailscale status
tailscale netcheck
tailscale ping --c=4 YOUR_TAILSCALE_IPV4
ssh -v ubuntu-dev
```

Tailscale 经 DERP 中继时仍可以工作，但交互延迟可能增加。若 IP 连通而 HTTPS 域名失败，检查 MagicDNS、系统代理和浏览器代理，使用实际 HTTPS 域名并保留 TLS 证书验证。
