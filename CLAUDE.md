# FlowPilot

AI 团队效能平台 (Tauri 桌面端)

## 架构

```
Tauri 2 (Rust) + React 19 + Vite + shadcn/ui
本地 SQLite + 内网 MySQL API
Proxy: Bun sidecar (FlowPilot 独立实现)
```

## 开发规范

### 会话记录与进度同步（强制）
- 触发条件：检测到“记录/归档/同步进度/固化规则”等意图时自动执行（无需显式口令）。
- 典型表达（示例而非前置条件）：
  - “记录到进度文件/上下文文件”
  - “写入 memos”
  - “后续都遵循/固化规则”
- 执行动作（按顺序）：
  1. 更新 `docs/task-plan.md` 的“增量进度”区块（本次改动、验证结果、未完成项）
  2. 更新 `tasks/findings.md` 的“最新上下文补充”区块（新增需求、已落地结果、关键决策）
  3. 记录 MemOS 一条摘要（包含日期 + 主题 + 文件落点）
- 存储分层要求（必须满足）：
  - MemOS 只写“可检索摘要”（粗筛层）
  - `docs/task-plan.md` / `tasks/findings.md` 写“可复用细节”（精取层）
  - 精取内容更新后，MemOS 必须带回指路径，保证可从摘要反查到文档
- 回复要求：在答复中明确列出已更新文件路径与关键内容，避免仅口头确认。

### 数据库 API
- 前端通过 Tauri SQL plugin (IPC) 访问本地 SQLite
- 团队数据通过 HTTP fetch 访问内网 API
- TanStack Query 分层: `['local', ...]` vs `['team', ...]`

### 账号模型
- `apiFormat`: `"anthropic"` | `"openai"` — 请求体格式
- `authType`: `"api-key"` | `"bearer"` — 认证 header 格式
- `targetModel`: 可选，覆盖模型名

### 配置文件操作
- 写入前自动备份到 config_backups 表
- Advisory file lock (.flowpilot.lock) + 原子 rename 写入
- 回滚支持 SHA-256 校验

### 主题 + 字体
- 主题: `document.documentElement.classList.toggle('dark')`
- 字体: `document.documentElement.setAttribute('data-font-size', size)`
- Tailwind `darkMode: 'class'`

### 路由策略
- `routing_strategy`: `"fill-first"` | `"round-robin"` — 存入 preferences 表
- fill-first: 按 priority 顺序，优先填满高优先级提供商
- round-robin: 请求均匀分配到所有活跃提供商
- Fallback: 429/500/502/503 或网络错误时自动重试下一个提供商
- 成功路由缓存 60 分钟（内存，proxy sidecar 进程内）
- failure_count >= 3 自动跳过，每 10 分钟探测恢复

### 设备 ID
- 格式: `{platform}-{short_uuid}` 如 `macos-a1b2c3d4`
- 首次启动生成，存入 preferences 表

### 团队 API
- `team_api_url`: 内网 API 地址，存 preferences 表
- `team_api_enabled`: 开关，false 时使用 mock 数据
- Auth: `X-Device-Id` + `X-User-Name` headers（内网无需 token）
- 团队 hooks 统一用 `["team", ...]` query key，staleTime 2 分钟
- 共享账号 API Key 使用 AES-256-GCM 加密（PBKDF2 100k iterations）
- 团队口令仅存内存（React Context），不写磁盘

## 开发

```bash
pnpm install
pnpm tauri dev      # 开发模式
pnpm tauri build    # 构建
pnpm test           # 单元测试
pnpm typecheck      # 类型检查
```

## 关键文件

| 文件 | 职责 |
|------|------|
| src/App.tsx | 根组件 + 路由（React.lazy 懒加载） |
| src/lib/db.ts | SQLite 访问层 |
| src/lib/api.ts | 团队 API 客户端（fetch + auth headers + 超时） |
| src/lib/crypto.ts | AES-256-GCM 加解密（Web Crypto API） |
| src/lib/scan-skills.ts | 本地 Skills 文件扫描 |
| src/lib/scan-conversations.ts | 多 App 对话历史扫描（Claude/Codex/Gemini） |
| src/hooks/ | TanStack Query hooks |
| src/pages/ | 页面组件 |
| src/components/ui/ | shadcn/ui 组件 |
| src-tauri/src/main.rs | Tauri 入口 + sidecar 管理 |
| src-proxy/server.ts | Proxy sidecar 入口（Bun HTTP + fallback 循环） |
| src-proxy/router.ts | 路由引擎（fill-first/round-robin + 缓存 + 健康管理） |
| src-proxy/backend-client.ts | 上游 API 转发（格式转换） |
| src/lib/provider-icons.ts | 提供商图标映射 |
| src/hooks/useRoutingStrategy.ts | 路由策略读写 hook |
| src/hooks/useTeamApi.ts | 团队 API 配置读取 hook |
| src/hooks/useTeamKey.tsx | 团队口令 Context Provider（内存，不持久化） |
| src/hooks/useSharedAccounts.ts | 共享账号 hook（mock/API 切换） |
| src/types/team.ts | 团队类型定义（TeamMember, Achievement, SharedAccount 等） |
| src/lib/mock-team-data.ts | 团队 mock 数据生成函数 |

## 页面结构（PRD v2）

| 分组 | 页面 | 路由 |
|------|------|------|
| 概览 | Dashboard | /dashboard |
| 代理 | 请求日志 | /requests |
| 代理 | 提供商管理（Accounts + Routing Tabs） | /backends |
| 代理 | 代理设置（启停 + 路由策略 + 规划模式） | /proxy-settings |
| 分析 | 用量分析 | /usage |
| 分析 | 对话统计 | /conversations |
| 工具箱 | Skills | /skills |
| 工具箱 | MCP 服务 | /mcp |
| 工具箱 | 提示词库 | /prompts |
| 设置 | Settings Dialog | /settings |
| 团队效能 | 排行榜 | /leaderboard |
| 团队效能 | 荣誉墙 | /honor |
| 团队效能 | 团队分析 | /team-analytics |
| 团队效能 | 团队动态 | /activity |

## 参考项目

| 项目 | 仓库 | 本地路径 | 用途 |
|------|------|----------|------|
| cc-switch | https://github.com/farion1231/cc-switch.git | /tmp/claude/cc-switch | AI 编码工具配置管理器，Skills/MCP/Provider 管理参考 |
| quotio | https://github.com/nguyenphutrong/quotio.git | /tmp/claude/quotio | macOS 原生应用参考 |
