# FlowPilot — AI 团队效能平台 PRD

> 版本: v1.0 | 日期: 2026-02-15

## 1. 产品概述

FlowPilot 是一个 Tauri 2 桌面应用（macOS + Windows），解决 AI 工具使用中的三大痛点：

| 痛点 | 解决方案 |
|------|----------|
| 多 AI 账号管理混乱 | 统一代理管理器 |
| 团队配置无法共享 | 配置中心 + 共享库 |
| 用量无法追踪 | 个人 + 团队分析仪表盘 |

## 2. 技术架构

```
┌─────────────────────────────────────────┐
│           Tauri 2 (Rust Shell)          │
│  ┌─────────────────┐  ┌──────────────┐  │
│  │  React 19 + Vite │  │ Bun Sidecar  │  │
│  │  (Frontend UI)   │  │ (Proxy Server)│  │
│  └────────┬────────┘  └──────┬───────┘  │
│           │                   │          │
│  ┌────────▼───────────────────▼───────┐  │
│  │         SQLite (本地数据)           │  │
│  └────────────────────────────────────┘  │
└─────────────────────────────────────────┘
                    │
          ┌─────────▼─────────┐
          │  内网 HTTP API     │
          │  (MySQL 团队数据)  │
          └───────────────────┘
```

### 技术栈

| 层 | 技术 |
|----|------|
| 桌面框架 | Tauri 2 + Rust |
| 前端 | React 19 + TypeScript + Vite 6 |
| UI | shadcn/ui + Tailwind CSS 3 |
| 状态管理 | TanStack Query v5 |
| 本地数据库 | SQLite (Tauri SQL plugin) |
| 远程数据 | 内网 MySQL (HTTP API) |
| 代理服务 | Bun sidecar (复用 tool-router) |
| 图表 | Recharts |

## 3. 四大模块

### 3.1 代理管理器 (Proxy Manager)

管理多个 AI 后端账号，统一代理转发。

- 账号 CRUD（支持 apiFormat + authType 双维度）
- 代理服务启停控制
- 实时请求日志
- 健康检查 + 延迟监控

### 3.2 配置中心 (Config Center)

本地配置管理，支持导入/导出。

- Prompts 管理（系统提示词模板）
- Skills 配置
- MCP Server 配置
- 配置文件安全写入（advisory lock + atomic rename）
- 写前自动备份

### 3.3 共享库 (Shared Library)

团队级配置共享，通过内网 API 同步。

- 共享提示词（带版本、标签、评分）
- 共享账号（API Key AES-256 加密）
- 共享 MCP 配置
- 发布/订阅机制

### 3.4 分析仪表盘 (Dashboard)

个人 + 团队用量分析。

- Token 用量趋势图
- 模型使用分布
- 成本估算
- 团队排行榜
- 时间段筛选

## 4. 用户身份

### 登录流程
1. 用户输入姓名
2. 系统生成 Device ID: `{platform}-{short_uuid}` (如 `macos-a1b2c3d4`)
3. 首次登录存入 SQLite preferences 表
4. 后续自动登录

### 认证机制
- JWT token，7 天有效期
- 设备 ID 绑定
- 无密码设计（内网环境）

## 5. 数据模型

### 本地 SQLite 表

```sql
-- 用户偏好
CREATE TABLE preferences (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 本地账号
CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  base_url TEXT NOT NULL,
  api_key TEXT NOT NULL,
  api_format TEXT NOT NULL DEFAULT 'openai',    -- 'openai' | 'anthropic'
  auth_type TEXT NOT NULL DEFAULT 'api-key',     -- 'api-key' | 'bearer'
  target_model TEXT,
  is_active INTEGER DEFAULT 1,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 代理请求日志
CREATE TABLE proxy_requests (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  model TEXT,
  input_tokens INTEGER DEFAULT 0,
  output_tokens INTEGER DEFAULT 0,
  latency_ms INTEGER,
  status_code INTEGER,
  error_message TEXT,
  synced INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (account_id) REFERENCES accounts(id)
);
CREATE INDEX idx_proxy_requests_created ON proxy_requests(created_at);
CREATE INDEX idx_proxy_requests_synced ON proxy_requests(synced);

-- 本地提示词
CREATE TABLE prompts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  tags TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 配置备份
CREATE TABLE config_backups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  config_type TEXT NOT NULL,
  content TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
```

### 远程 MySQL 表 (通过 HTTP API 访问)

```sql
-- 共享账号
shared_accounts (id, name, base_url, encrypted_api_key, api_format, auth_type,
                 target_model, created_by, created_at, updated_at)

-- 共享提示词
shared_prompts (id, title, content, tags, version, author, rating, download_count,
                created_at, updated_at)

-- 共享 MCP 配置
shared_mcp_configs (id, name, config_json, description, author, created_at, updated_at)

-- 用量上报
usage_reports (id, device_id, user_name, account_id, model, input_tokens, output_tokens,
              latency_ms, reported_at)
```

## 6. UI 设计规范

### Design Tokens

| Token | 值 |
|-------|-----|
| Font | Inter |
| Border Radius | 12px |
| Primary Color | #137fec |
| Color Mode | Light (default) + Dark |
| Font Size | 3 档: small(12px) / medium(14px) / large(16px) |
| Style | shadcn/ui neutral palette |

### 主题切换
- Tailwind `darkMode: 'class'`
- `document.documentElement.classList.toggle('dark')`

### 字体大小
- `document.documentElement.setAttribute('data-font-size', size)`
- CSS 变量: `--font-size-base`, `--font-size-sm`, `--font-size-lg`

### Stitch 设计稿
- 项目 ID: `4378089171952552748`
- 已生成: 登录页(Light/Dark)、设置面板、主界面 Dashboard
- 待生成: 代理状态页、共享提示词页、配置中心页、团队分析页

## 7. 账号模型详解

双维度配置解决 API 兼容性问题：

| 场景 | apiFormat | authType | 示例 |
|------|-----------|----------|------|
| 标准 OpenAI | openai | api-key | OpenAI 官方 |
| 标准 Anthropic | anthropic | api-key | Anthropic 官方 |
| Anthropic 格式 + Bearer | anthropic | bearer | api5.ai |
| OpenAI 格式 + Bearer | openai | bearer | cursorhub |

```typescript
interface Account {
  id: string
  name: string
  baseUrl: string
  apiKey: string
  apiFormat: 'openai' | 'anthropic'
  authType: 'api-key' | 'bearer'
  targetModel?: string
  isActive: boolean
  sortOrder: number
}
```

## 8. 格式转换引擎 (Format Converter)

> 详细逆向分析见 `docs/quotio-format-converter-analysis.md`

代理服务核心：在 Anthropic ↔ OpenAI 两种 API 格式间双向转换。
基于 Quotio/CLIProxyAPI (Go binary, 内部代号 "kiro") 的逆向分析，实现 7 个关键模式：

| # | 模式 | 说明 |
|---|------|------|
| 1 | Thinking Mode 动态控制 | budget_tokens / 模型名 hint 自动启停 |
| 2 | Tool Use 去重 | Set<id> 去重，防止重复 tool_use block |
| 3 | 大内容截断 + 引导 | 80K 字符软截断 + SOFT_LIMIT_REACHED 提示 |
| 4 | JSON 修复 | 补全未闭合引号/括号，处理截断的 tool_call args |
| 5 | 空内容兜底 | 空消息填充 `" "` 防止 API 拒绝 |
| 6 | 流式 Block 关闭 | openBlockIndices 追踪 + message_stop 前自动关闭 |
| 7 | Schema 清理 | 剥离 cache_control、deprecated 等非标准字段 |

### 已实现文件
- `tool-router/src/format-converter.ts` — 完整实现
- 新增函数: `shouldEnableThinking()`, `truncateToolResult()`, `repairJSON()`, `sanitizeJsonSchema()`

### 待办
- [ ] Token 估算兜底 (tiktoken fail → chars estimate)
- [ ] base64 image 传递测试
- [ ] cache_control 注入 (目前只做剥离)
- [ ] 端到端测试 (真实 Claude Code 请求序列)

## 9. 团队成员管理

### 功能概述
管理员可邀请/移除团队成员，设置角色权限，控制共享库的发布权限。
支持按分组管理（如前端组/后端组），团队分析可按组筛选。

### 角色权限

| 角色 | 浏览共享库 | 下载/使用 | 发布到共享库 | 管理成员 | 管理共享账号 | 管理分组 |
|------|-----------|----------|-------------|---------|------------|---------|
| member | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

### 数据模型 (远程 MySQL)

```sql
-- 团队成员表
team_members (
  id TEXT PRIMARY KEY,
  user_name TEXT NOT NULL,
  device_id TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',  -- 'admin' | 'member'
  group_id TEXT,                         -- 所属分组 (可选)
  invited_by TEXT,
  joined_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX idx_team_members_device ON team_members(device_id);

-- 团队分组表
team_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,                    -- 如 "前端组"、"后端组"
  description TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

-- 邀请记录
team_invitations (
  id TEXT PRIMARY KEY,
  invite_code TEXT NOT NULL UNIQUE,
  created_by TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  group_id TEXT,                         -- 邀请时可指定分组
  used_by TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
```

### 用户流程
1. **管理员生成邀请码** → 6 位短码，7 天有效，可指定分组
2. **新成员输入邀请码** → 登录时填写，自动加入团队 + 分组
3. **权限控制** → 发布提示词/MCP 时检查角色
4. **分组管理** → 创建/编辑/删除分组，调整成员分组
5. **团队分析** → 按分组筛选用量数据

### UI 页面
- 团队成员列表页 (TeamMembersPage) — 按分组分栏展示
- 分组管理弹窗 (GroupDialog) — CRUD 分组
- 邀请码生成弹窗 (InviteDialog) — 可选分组
- 角色切换 + 分组调整操作

## 10. 规划模式 (Planning Mode)

### 功能概述
代理默认为「基础模式」——直通转发，行为和原生 Claude Code 一致。
用户可手动切换为「规划模式」——代理感知任务类型，智能分发到最合适的模型。

### 两种模式

| 模式 | 行为 | 适用场景 |
|------|------|----------|
| **基础模式** (默认) | 直通转发，不做任务分析 | Claude Code 原生体验 |
| **规划模式** | 分析任务 → 拆解 → 分发到最优模型组合 | 复杂项目、多模型协作 |

### 模型能力分工

| 模型 | 能力标签 | 擅长场景 |
|------|---------|---------|
| Claude (Opus/Sonnet) | reasoning, coding | 复杂推理、架构设计、代码审查 |
| OpenAI Codex/GPT | fast-coding | 快速代码生成、补全、重构 |
| Gemini | multimodal, search | 图片理解、网页搜索、大上下文分析 |

### 规划模式工作流

```
用户请求 → 任务分析器 → 任务类型判定
                         │
           ┌─────────────┼─────────────┐
           ▼             ▼             ▼
     reasoning       fast-coding    multimodal
     Claude Opus     Codex/GPT      Gemini
     (架构/审查)     (代码生成)     (图片/搜索)
```

### 与现有 tool-router 的关系

现有 `router.ts` 已实现基础任务分类：
- `classifyTask()` — 3 信号源（system prompt / tool name / message count）
- `backendRoles` — 按角色分配后端

规划模式在此基础上增强：
1. **任务链感知** — 不只看单次请求，追踪整个会话的任务上下文
2. **能力标签匹配** — 每个后端配置 `capabilities` 字段，规划器按标签匹配
3. **切换控制** — FlowPilot UI 提供开关，通过 config 中 `planningMode: true/false` 控制

### 配置扩展

```typescript
interface BackendConfig {
  // ... existing fields
  capabilities?: ('reasoning' | 'coding' | 'fast-coding' | 'multimodal' | 'search')[]
}

interface Config {
  // ... existing fields
  planningMode?: boolean  // 规划模式开关
}
```

### UI 交互
- 顶栏或侧边栏显示当前模式（基础/规划）
- 一键切换按钮
- 规划模式下显示任务分发日志（哪个请求发给了哪个模型）
- 设置页可配置每个模型的能力标签
