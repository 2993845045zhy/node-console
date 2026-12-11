# 维护与配置

本页以 Linux 为例。Windows 安装配置、任务名称和维护命令参见 [Windows 部署指南](WINDOWS.md)。

安装配置位于 ~/.config/node-console/config.json，文件权限应为 600。

| 字段 | 含义 |
| --- | --- |
| port | 控制台本机 HTTP 端口 |
| metrics_port | 只读遥测内部端口，默认 3021 |
| public_url | Tailscale Serve 实际 HTTPS URL |
| ssh_user | SSH 登录的 Linux 用户，默认安装用户 |
| model_port | 模型本机监听端口 |
| model_unit | Linux 用户级模型 service 的名称，留空可只监控 |
| windows_model_task | Windows 用户级模型任务的名称，留空可只监控 |
| strata_enabled | 是否启用 Strata 专有设置和指标 |
| model_remote_url | 可选的远程兼容 API 地址（含 /v1） |
| model_api_key | 仅服务器端使用的可选模型 API Key |
| cockpit_url、netdata_url | 可选的远程工具地址 |
| mounts | 额外监控的绝对挂载目录 |
| password_hash、secret_key | 安装时生成的登录与会话配置 |

三个服务端口应互不相同。默认端口已被其他程序使用时，选择其他 Dashboard 或模型端口，并按需修改 metrics_port。修改后重启两个用户服务。

```bash
systemctl --user status node-console.service node-console-metrics.service
journalctl --user -u node-console.service -u node-console-metrics.service -n 100 --no-pager
```

Node 作为用户服务跟随该用户的 systemd 实例。如需开机后未登录也运行，请由管理员按需启用 loginctl enable-linger。

## 可选系统工具

Netdata 提供额外的历史趋势及告警，Cockpit 提供独立的系统管理界面。Node 会检测已安装服务。系统级服务由管理员在终端管理。对其他设备提供这些应用时，请按上游文档配置认证与私有 HTTPS。

## 修改密码

在项目目录下运行：

```bash
.venv/bin/python -m node_console.reset_password
systemctl --user restart node-console.service
```

会话密钥也会重新生成，现有登录失效。

## 升级

更新仓库文件后重新运行 ./install.sh。安装程序保留现有配置，更新依赖与 Node 用户服务。

## 卸载

```bash
systemctl --user disable --now node-console.service node-console-metrics.service
rm ~/.config/systemd/user/node-console.service ~/.config/systemd/user/node-console-metrics.service
systemctl --user daemon-reload
```

如不再需要 Node 的远程转发，使用 tailscale serve status 确认该条路由，再按官方文档移除对应转发。按需备份并删除 Node 安装配置和项目目录。
