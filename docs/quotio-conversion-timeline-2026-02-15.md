# Quotio 协议转换时间线（2026-02-15）

## 研究目标

基于 Quotio 最新请求日志，提炼可复刻的协议转换链路：

- 入口请求头（Anthropic）
- 模型映射（Anthropic request -> OpenAI upstream）
- 工具调用映射（function_call -> tool_use）
- fallback / retry 行为证据

日志目录：`/Users/jinjia/Library/Application Support/Quotio/logs`

---

## 样本范围（最新）

本次使用 3 条样本：

1. `v1-messages-2026-02-15T163323-9675cc4e.log`
2. `v1-messages-2026-02-15T163304-f4cb34ed.log`
3. `v1-messages-2026-02-15T163347-f3f0be9e.log`

---

## 转换步骤时间线

### T0 - 入站（Anthropic `/v1/messages`）

证据（样本 1）：

- `URL: /v1/messages?beta=true` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:3`
- `Anthropic-Beta: claude-code-...` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:12`
- `Anthropic-Version: 2023-06-01` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:22`
- `User-Agent: claude-cli/2.1.42` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:21`

结论：Quotio 对外提供 Anthropic 兼容入口。

### T1 - 上游请求映射（OpenAI Responses / Codex）

证据：

- 上游 1：`https://www.cursorhub.cloud/openai/responses` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:34`、`/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163347-f3f0be9e.log:34`
- 上游 2：`https://chatgpt.com/backend-api/codex/responses` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163304-f4cb34ed.log:34`

结论：同一 Anthropic 入口可路由到不同 OpenAI/Codex upstream。

### T2 - 上游鉴权形态可切换

证据：

- API Key：`type=api_key` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:36`
- OAuth：`type=oauth` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163304-f4cb34ed.log:36`

结论：Quotio 的 provider 层把账号体系抽象化，不依赖单一 auth 机制。

### T3 - 上游响应（SSE）

证据：

- `=== API RESPONSE 1 ===` + `Status: 200` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:53`、`/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:56`
- 其他样本同样为 `Status: 200`（`/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163304-f4cb34ed.log:58`、`/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163347-f3f0be9e.log:56`）

结论：上游请求在样本中全部成功返回 SSE。

### T4 - 出站回包重组（Anthropic SSE）

证据（样本 1）：

- `event: message_start` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:258`
- `event: content_block_start` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:261`
- `event: message_delta` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:357`
- `event: message_stop` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:360`

结论：OpenAI 流事件被重组为 Anthropic 风格 SSE 事件序列。

### T5 - 工具调用映射（关键）

证据 A（Edit）：

- `content_block_start` 中出现 `"type":"tool_use"` + `"name":"Edit"` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163304-f4cb34ed.log:524`
- `stop_reason:"tool_use"` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163304-f4cb34ed.log:830`

证据 B（Bash）：

- `content_block_start` 中出现 `"type":"tool_use"` + `"name":"Bash"` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163347-f3f0be9e.log:315`
- `stop_reason:"tool_use"` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163347-f3f0be9e.log:423`

结论：上游 function/tool call 被转换成 Claude Code 可执行的 `tool_use` 块。

### T6 - 非工具结束路径

证据（样本 1）：

- `stop_reason:"end_turn"` 见 `/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T163323-9675cc4e.log:358`

结论：无工具场景会正常走 `end_turn`。

---

## fallback / retry 观察

### 结论（本批样本）

- 在本次 16:33 时间窗口样本中，未观察到 fallback/retry。
- 证据：样本及同窗口文件（扫描范围：`/Users/jinjia/Library/Application Support/Quotio/logs/v1-messages-2026-02-15T1633*.log`）均仅出现 `=== API REQUEST 1 ===`，未见 `=== API REQUEST 2 ===` / `=== API REQUEST 3 ===`。

### 备注

- 这不代表系统不支持 fallback，只代表“本批样本没有触发”。
- 建议单独构造上游故障再采样（超时 / 401 / 空流）。

---

## 对标实现清单（我们项目）

### 1) Ingress Normalizer（Anthropic 入站归一化）

- 接口：`/v1/messages`
- 保留关键信息：`Anthropic-Version`、`Anthropic-Beta`、`metadata`
- 标准化消息结构：`system/messages/tools/tool_choice/stream`

### 2) Upstream Request Builder（到 OpenAI/Codex）

- 将 Anthropic 请求映射为 OpenAI Responses 格式
- 支持多上游 URL（`/openai/responses`、`/backend-api/codex/responses`）
- 统一 provider auth 适配（api_key + oauth）

### 3) Stream Translator（OpenAI SSE -> Anthropic SSE）

- 建立事件映射：
  - `response.*` / output item -> `message_start` / `content_block_*` / `message_delta` / `message_stop`
- thinking 与 text 分块输出
- usage 聚合到 `message_delta.usage`

### 4) Tool Bridge（函数调用桥接）

- 上游 function/tool call -> `content_block.type = tool_use`
- `call_id`、`name`、`arguments` -> `tool_use.id/name/input`
- tool call 结束时设置 `stop_reason = tool_use`

### 5) Fallback State Machine（重试与回退）

- 触发条件：HTTP 错误、空流、首包超时、结构不可解析
- 状态：`REQUEST_1 -> REQUEST_2 -> REQUEST_3`
- 每次重试记录 attempt（URL、auth_id、error、latency、status）

### 6) Observability（可观测性）

- 每次请求独立日志文件（入站 + 每个 upstream attempt + 出站）
- 关键信号：
  - upstream URL
  - auth provider/type（脱敏）
  - 事件序列完整性（message_start -> message_stop）
  - stop_reason 统计（`end_turn` vs `tool_use`）

---

## 验证清单（实现后）

- [ ] Anthropic 客户端可直连 `/v1/messages`
- [ ] OpenAI upstream 可返回并被正确重组为 Anthropic SSE
- [ ] `tool_use` 在 Edit/Bash 两类工具均可稳定触发
- [ ] `end_turn` 与 `tool_use` 两条终止路径均正确
- [ ] fallback 触发时能看到 `API REQUEST 2+` 及完整失败原因
- [ ] 日志默认脱敏（Authorization、token、prompt 中敏感字段）
