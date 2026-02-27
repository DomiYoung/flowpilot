# FlowPilot: 同步 tool-router 数据 + 重建 UI — Findings

## 背景

tool-router (`~/.claude/tool-router/data/router.db`) 已积累真实数据：
- 7 个 API 后端账号
- 2452 条请求记录
- 794 个 session

FlowPilot 当前页面大多是占位符，需要将真实数据接入并重建 UI。

## 现状分析

### 数据库
- FlowPilot 使用 Tauri SQL plugin + SQLite (`flowpilot.db`)
- 已有 2 个 migration (initial + add_provider)
- `proxy_requests` 表缺少 tool-router 的关键字段 (backend, cost_usd, ttfb_ms, success 等)
- 无 sessions 表

### 前端
- DashboardPage: 纯占位符
- AccountsPage: 卡片列表，功能完整但不够紧凑
- ProxyPage: 有基础状态监控，但请求日志无分页/筛选

### 代理功能
- `sidecar.rs` 通过 `bun run src-proxy/server.ts` 启动本地代理
- `src-proxy/` 目录完整，代理启停功能真实可用

## 技术决策

1. **双 SQLite 读写分离**: 只读打开 tool-router DB，写入 FlowPilot DB
2. **Migration 扩展而非重建**: ALTER TABLE ADD COLUMN 逐列添加
3. **Stitch 设计稿对齐**: 从 Stitch MCP 拉取 HTML，转换为 shadcn/ui 组件
4. **进度条替代饼图**: Backend Distribution 用进度条更易读

## 约束

- Tauri IPC 为唯一主路径，不做 Web fallback
- shadcn/ui 默认色系 + 浅色主题
- 本地 SQLite 存储，API Key 不上传远程

## 最新上下文补充 (2026-02-16)

### 用户新增需求
- 新建账号需要支持 Quotio / cc-switch 风格的“模式 -> 模型”配置
- 模型配置采用双层结构：基础模式 (`opus/sonnet/haiku`) + 规划模式 (`reasoning/coding/lightweight`)
- 测试连接失败信息需要完整展示且可关闭
- 账号弹窗需要解决高度不足、内容显示不全的问题
- 厂商图标映射要求：`codex` 使用 OpenAI 图标，`glm` 使用智谱图标

### 已落地结果
- `AccountForm` 完成双层模型配置与预置模型选择
- `AccountsPage` 新建/编辑弹窗增加最大高度与滚动能力
- `provider-icons` 完成 `codex/glm` 映射修正
- `backend-client` 模型读取已兼容新旧 `mode_models` 结构
