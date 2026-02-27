# Quotio/CLIProxyAPI 格式转换逆向分析

> 日期: 2026-02-15
> 项目: tool-router `src/format-converter.ts`
> 参考对象: Quotio CLIProxyAPI 二进制（Go 编译）
> 方法: `strings` 命令提取二进制中的日志/错误信息，推断内部转换逻辑

---

## 背景

tool-router 需要在 Anthropic 和 OpenAI 两种 API 格式之间做双向转换（Anthropic ↔ OpenAI）。原有 `format-converter.ts` 实现较为基础，缺少对边界情况的处理。

Quotio/CLIProxyAPI 是一个成熟的商业级 Go 二进制代理，内部代号 **"kiro"**，在格式转换方面处理更专业。通过逆向分析其日志字符串，提取了 7 个关键转换模式并应用到我们的实现中。

---

## 逆向发现：7 个关键模式

### 1. Thinking Mode 动态控制

**二进制证据:**
```
kiro: thinking mode disabled via budget_tokens <= 0
kiro: thinking mode enabled via model name hint
```

**逻辑:**
- `budget_tokens <= 0` → 禁用 thinking
- `thinking.type === "enabled"` 且 `budget_tokens > 0` → 启用
- 模型名包含 `thinking` 或 `agentic` → 启用
- 启用时注入 `<thinking_mode>enabled</thinking_mode>` 到 system prompt

**实现:**
```typescript
function shouldEnableThinking(request: AnthropicRequest): boolean {
  if (request.thinking?.budget_tokens !== undefined && request.thinking.budget_tokens <= 0) return false;
  if (request.thinking?.type === "enabled" && (request.thinking.budget_tokens ?? 0) > 0) return true;
  const model = request.model.toLowerCase();
  if (model.includes("thinking") || model.includes("agentic")) return true;
  return false;
}
```

### 2. Tool Use 去重

**二进制证据:**
```
kiro: removing ID-duplicate tool use: %s (name: %s)
kiro: skipping duplicate tool use in stream
```

**逻辑:**
- 请求侧：用 `Set<string>` 记录已见 `tool_use.id`，遇到重复直接跳过
- 流式响应侧：同样去重，防止后端返回重复 tool_use block

**实现:**
```typescript
const seenToolIds = new Set<string>();
// 在处理 tool_use block 时:
if (block.type === "tool_use" && block.id) {
  if (seenToolIds.has(block.id)) continue; // 跳过重复
  seenToolIds.add(block.id);
}
```

### 3. 大内容截断 + 引导提示

**二进制证据:**
```
kiro: buildClaudeResponse emitting truncated tool with SOFT_LIMIT_REACHED
kiro: streamToChannel emitting truncated tool with SOFT_LIMIT_REACHED
```

**逻辑:**
- tool_result 内容超过 80K 字符时截断
- 追加引导提示 `[Content truncated due to length...]`
- 非硬性截断（SOFT_LIMIT），保留尽量多的上下文

**实现:**
```typescript
const TOOL_RESULT_MAX_CHARS = 80_000;
const TRUNCATION_GUIDANCE = "\n\n[Content truncated due to length...]";

function truncateToolResult(content: string): string {
  if (content.length <= TOOL_RESULT_MAX_CHARS) return content;
  return content.slice(0, TOOL_RESULT_MAX_CHARS) + TRUNCATION_GUIDANCE;
}
```

### 4. JSON 修复

**二进制证据:**
```
kiro: repairJSON - JSON is already valid, returning unchanged
```

**逻辑:**
- 后端返回的 tool_call arguments 可能被截断
- 先尝试直接 parse，成功则原样返回
- 失败时尝试修复：补全未闭合引号、补全未闭合括号
- 修复后再验证，仍然失败则返回原始字符串

**实现:**
```typescript
function repairJSON(str: string): string {
  try { JSON.parse(str); return str; } catch {
    let repaired = str.trim();
    // 补全未闭合引号
    const quoteCount = (repaired.match(/(?<!\\)"/g) || []).length;
    if (quoteCount % 2 !== 0) repaired += '"';
    // 补全未闭合括号
    const opens = (repaired.match(/[{[]/g) || []).length;
    const closes = (repaired.match(/[}\]]/g) || []).length;
    for (let i = 0; i < opens - closes; i++) {
      const lastOpen = Math.max(repaired.lastIndexOf("{"), repaired.lastIndexOf("["));
      repaired += repaired[lastOpen] === "{" ? "}" : "]";
    }
    try { JSON.parse(repaired); return repaired; } catch { return str; }
  }
}
```

### 5. 空内容兜底

**二进制证据:**
```
kiro: assistant content was empty, using default
```

**逻辑:**
- assistant 或 user 消息内容为空时，填充 `" "`（空格）
- 防止 OpenAI API 拒绝空 content

**实现:**
```typescript
if (!parts.length) {
  parts.push({ type: "text", text: " " });
}
```

### 6. 流式 Block 正确关闭

**二进制证据:**
通过分析流式处理相关的字符串模式推断。

**逻辑:**
- 每个 `content_block_start` 必须有对应的 `content_block_stop`
- 用 `openBlockIndices` 追踪所有已开启但未关闭的 block
- 收到 `message_stop` 前，为所有未关闭 block 生成 `content_block_stop` 事件

**实现:**
```typescript
interface StreamConversionState {
  openBlockIndices: Set<number>;  // 追踪已开启的 block index
  // ...
}

// content_block_start 时记录
state.openBlockIndices.add(blockIndex);

// content_block_stop 时移除
state.openBlockIndices.delete(blockIndex);

// message_stop 前关闭所有未关闭 block
for (const idx of state.openBlockIndices) {
  events.push({ type: "content_block_stop", index: idx });
}
state.openBlockIndices.clear();
```

### 7. Schema 清理

**二进制证据:**
```
failed to inject cache_control into tools array
```

**逻辑:**
- 转换给 OpenAI 时，剥离 Anthropic 特有字段：`cache_control`
- 同时清理 JSON Schema 中非标准字段：`deprecated`、`x-google-identifier`、`x-google-enum-descriptions`

**实现:**
```typescript
const SCHEMA_STRIP_FIELDS = new Set([
  "deprecated", "x-google-identifier", "x-google-enum-descriptions"
]);

function sanitizeJsonSchema(schema: Record<string, unknown>): Record<string, unknown> {
  const cleaned = { ...schema };
  for (const field of SCHEMA_STRIP_FIELDS) {
    delete cleaned[field];
  }
  // 递归处理 properties
  if (cleaned.properties && typeof cleaned.properties === "object") {
    cleaned.properties = Object.fromEntries(
      Object.entries(cleaned.properties).map(([k, v]) =>
        [k, sanitizeJsonSchema(v as Record<string, unknown>)]
      )
    );
  }
  return cleaned;
}
```

---

## 对 format-converter.ts 的修改总结

| 修改点 | 函数/位置 | 变化 |
|--------|-----------|------|
| Thinking 控制 | `shouldEnableThinking()` | 新增函数 |
| 内容截断 | `truncateToolResult()` | 新增函数 |
| JSON 修复 | `repairJSON()` | 新增函数 |
| Tool 去重 | `convertAnthropicMessageToOpenAI()` | 新增 `seenToolIds` 参数 |
| 空内容兜底 | `convertAnthropicMessageToOpenAI()` | 空 parts 时填充空格 |
| Thinking 注入 | `convertAnthropicToOpenAI()` | system prompt 注入 thinking_mode |
| Thinking 剥离 | `convertAnthropicMessageToOpenAI()` | thinking block 不再转为文本 |
| 流式去重 | `convertOpenAIStreamChunkToAnthropic()` | 新增 `seenToolIds` state |
| Block 关闭 | `convertOpenAIStreamChunkToAnthropic()` | 新增 `openBlockIndices` 追踪 |
| Tool Args 累积 | `convertOpenAIStreamChunkToAnthropic()` | 新增 `toolArgsAccumulated` |
| Schema 清理 | `sanitizeJsonSchema()` | 使用 Set 支持多字段 |
| 类型扩展 | `AnthropicContentBlock` | 新增 `is_error`, `cache_control` |
| 类型扩展 | `AnthropicTool` | 新增 `cache_control` |

---

## 新对话使用指南

如果你需要继续优化 format-converter.ts，在新对话中：

```
读一下 /Users/jinjia/projects/flowpilot/docs/quotio-format-converter-analysis.md
然后读一下 /Users/jinjia/.claude/tool-router/src/format-converter.ts
```

这样新对话就能理解：
1. **为什么**这样设计（参考 Quotio 的成熟模式）
2. **具体改了什么**（7 个模式 + 修改点对照表）
3. **怎么继续**（哪些函数、哪些 state 字段）

---

## 待办 / 后续优化

- [ ] Token 估算：Quotio 有 `tiktoken count failed, estimated from chars` 兜底逻辑，我们可以加
- [ ] 图片处理：当前 base64 image 传递可能需要更多测试
- [ ] cache_control 注入：Quotio 有 `failed to inject cache_control into tools array` 日志，说明它尝试在 tools 里注入 cache_control，我们暂时只做剥离
- [ ] 完整端到端测试：用真实 Claude Code 请求序列验证所有 7 个模式
