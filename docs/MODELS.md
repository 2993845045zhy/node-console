# 本地模型接入

Node 不打包模型权重或推理引擎。先安装适合硬件的推理引擎，测试 OpenAI 兼容接口。推荐模型进程仅监听 127.0.0.1。

## 通用 OpenAI 兼容服务

可用 llama.cpp、Ollama 等支持 OpenAI 兼容接口的引擎。以下是 llama.cpp 用户服务的示例，路径和模型文件需根据实际情况修改。参考 [llama.cpp 上游文档](https://github.com/ggml-org/llama.cpp/tree/master/tools/server) 或 [Ollama OpenAI compatibility](https://docs.ollama.com/openai)。

创建 ~/.config/systemd/user/local-model.service：

```ini
[Unit]
Description=Local model runtime
After=network.target

[Service]
Type=simple
ExecStart=/absolute/path/to/llama-server -m /absolute/path/to/model.gguf --host 127.0.0.1 --port 8080
Restart=on-failure
RestartSec=5

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start local-model.service
curl -f http://127.0.0.1:8080/v1/models
```

在 ~/.config/node-console/config.json 设置以下字段，保留原来的密码哈希、会话密钥等字段。

```json
{
  "model_port": 8080,
  "model_unit": "local-model.service",
  "strata_enabled": false
}
```

```bash
systemctl --user restart node-console.service node-console-metrics.service
```

如果推理 API 要求 Bearer Token，可通过安装本机私有配置的 model_api_key 设置。Node 不会将该值传给浏览器。

使用 Ollama 时，其默认端口通常为 11434，填写实际端口即可。如果它由系统级 service 运行，Node 可展示模型 API 状态，系统服务的启停由管理员管理。

## Strata 集成

安装与你硬件及操作系统相匹配的 [Strata](https://github.com/Niko1221/Strata)，启动可访问的本地推理 API。Node 中的原生 UI 来自 Strata 的 MIT 许可 Web 界面。

配置 model_port 为 Strata 实际端口，model_unit 为对应用户级 systemd 服务（留空只监控），并设置 strata_enabled 为 true。适配的 Strata 接口包括 /health、/metrics、/settings、/config 及加载、卸载接口。后端版本不匹配时请使用相应版本的 Strata。其他引擎可使用通用模式。

## 从其他电脑调用模型

通过已有 SSH 连接建立本地端口转发，保持服务器模型的回环监听：

```bash
ssh -N -L 18080:127.0.0.1:8080 ubuntu-dev
```

保持 SSH 窗口运行，在客户端 OpenAI 兼容应用填写 http://127.0.0.1:18080/v1。模型 API 的认证由推理引擎负责。

如果需要常驻 Tailnet 模型 API，给模型设置独立认证，按 [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve) 配置私有转发，在 Node 的 model_remote_url 字段填写包含 /v1 的实际访问地址。根据 Tailnet 访问控制限制访问设备。
