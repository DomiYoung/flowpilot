# FlowPilot 任务计划

> 基于 PRD v1.0 | 更新: 2026-02-15

## Phase 1: 基础框架 + 登录 + 代理管理

目标：搭建可运行的 Tauri 应用，实现核心代理功能。

| ID | 任务 | 状态 | 预估 | 依赖 |
|----|------|------|------|------|
| P1.1 | Tauri 项目初始化 (src-tauri/) | ✅ 部分完成 | 30min | - |
| P1.2 | 前端骨架 (React + Router + Layout) | 🔲 待开始 | 30min | P1.1 |
| P1.3 | shadcn/ui + 主题系统 + 字体大小 | 🔲 待开始 | 30min | P1.2 |
| P1.4 | SQLite 初始化 + 数据访问层 | 🔲 待开始 | 30min | P1.1 |
| P1.5 | 登录页 (姓名输入 + Device ID 生成) | 🔲 待开始 | 20min | P1.3, P1.4 |
| P1.6 | 账号管理 CRUD (本地 SQLite) | 🔲 待开始 | 30min | P1.4 |
| P1.7 | 代理服务控制 (Sidecar 启停) | 🔲 待开始 | 30min | P1.6 |

### P1.1 详情: Tauri 项目初始化
- [x] package.json, tsconfig.json, vite.config.ts
- [ ] src-tauri/Cargo.toml + tauri.conf.json
- [ ] src-tauri/src/main.rs (Tauri 入口)
- [ ] src-tauri/capabilities/ (权限配置)
- [ ] pnpm install + tauri dev 验证

### P1.2 详情: 前端骨架
- [ ] src/main.tsx (React 入口)
- [ ] src/App.tsx (Router + QueryClientProvider)
- [ ] src/pages/LoginPage.tsx (占位)
- [ ] src/pages/DashboardPage.tsx (占位)
- [ ] src/components/layout/AppLayout.tsx (侧边栏 + 顶栏)
- [ ] index.html

### P1.3 详情: UI 系统
- [ ] tailwind.config.ts (darkMode: 'class')
- [ ] src/styles/globals.css (CSS 变量 + font-size tiers)
- [ ] src/lib/utils.ts (cn 函数)
- [ ] src/components/ui/button.tsx (shadcn)
- [ ] src/components/ui/input.tsx (shadcn)
- [ ] src/components/ui/dialog.tsx (shadcn)
- [ ] src/hooks/useTheme.ts
- [ ] src/hooks/useFontSize.ts

### P1.4 详情: 数据层
- [ ] src/lib/db.ts (SQLite 连接 + 初始化)
- [ ] src/lib/schema.sql (建表语句)
- [ ] src/lib/migrations.ts (版本管理)
- [ ] src/types/database.ts (TypeScript 类型)

### P1.5 详情: 登录页
- [ ] src/pages/LoginPage.tsx (姓名输入表单)
- [ ] src/lib/device-id.ts (UUID 生成 + 平台检测)
- [ ] src/hooks/useAuth.ts (登录状态管理)
- [ ] 首次启动 → 登录页，后续自动跳过

### P1.6 详情: 账号管理
- [ ] src/pages/AccountsPage.tsx (列表 + CRUD)
- [ ] src/components/accounts/AccountForm.tsx (表单)
- [ ] src/components/accounts/AccountCard.tsx (卡片)
- [ ] src/hooks/useAccounts.ts (TanStack Query)
- [ ] apiFormat + authType 双维度配置

### P1.7 详情: 代理服务
- [ ] src-tauri/src/sidecar.rs (Sidecar 管理)
- [ ] src/hooks/useProxy.ts (启停控制)
- [ ] src/components/proxy/ProxyStatus.tsx (状态指示)
- [ ] 崩溃恢复: 指数退避 (1s→2s→4s)，最大 3 次/5 分钟

## Phase 2: 配置中心 + 共享库

| ID | 任务 | 状态 | 预估 | 依赖 |
|----|------|------|------|------|
| P2.1 | 本地提示词管理 | 🔲 待开始 | 30min | P1.4 |
| P2.2 | 配置文件安全读写 | 🔲 待开始 | 30min | P1.4 |
| P2.3 | 内网 API 客户端 | 🔲 待开始 | 20min | P1.5 |
| P2.4 | 共享提示词 (发布/浏览/下载) | 🔲 待开始 | 30min | P2.3 |
| P2.5 | 共享账号 (加密存储) | 🔲 待开始 | 30min | P2.3 |

## Phase 3: 分析仪表盘

| ID | 任务 | 状态 | 预估 | 依赖 |
|----|------|------|------|------|
| P3.1 | 请求日志记录 + 上报 | 🔲 待开始 | 20min | P1.7 |
| P3.2 | 个人用量仪表盘 | 🔲 待开始 | 30min | P3.1 |
| P3.3 | 团队分析页 | 🔲 待开始 | 30min | P2.3, P3.1 |

## Phase 4: 打磨 + 发布

| ID | 任务 | 状态 | 预估 | 依赖 |
|----|------|------|------|------|
| P4.1 | 离线模式 + 降级 | 🔲 待开始 | 30min | P2.3 |
| P4.2 | 设置页面 (主题/字体/通用) | 🔲 待开始 | 20min | P1.3 |
| P4.3 | 构建 + 分发 (macOS/Windows) | 🔲 待开始 | 30min | All |

## 当前进度

- ✅ 项目配置文件 (package.json, tsconfig.json, vite.config.ts)
- ✅ 架构评审完成 (docs/architecture-review.md)
- ✅ UI 设计稿生成 (Stitch, 4 screens)
- ✅ Git 初始化 + 首次提交
- 🔄 下一步: 完成 P1.1 (Tauri 初始化) → P1.2 (前端骨架)

## 增量进度 (2026-02-16)

### 账号模型配置与弹窗体验优化
- ✅ AccountForm 完成双层模型配置：`base (opus/sonnet/haiku)` + `planning (reasoning/coding/lightweight)`
- ✅ 预置模型选择器支持基础模式和规划模式两组字段
- ✅ 测试连接失败详情可关闭，且错误文本区可滚动查看完整信息
- ✅ 新建/编辑账号弹窗增加 `max-h-[85vh]` + `overflow-y-auto`，解决内容显示不全
- ✅ 厂商图标映射补齐：`codex -> openai icon`、`glm -> zhipu icon`

### Proxy 兼容与验证
- ✅ `pickModeModel` 支持 `planning -> base -> root` 三层兼容读取，兼容旧结构数据
- ✅ 验证通过：`pnpm typecheck`、`pnpm test`
- ⚠️ `pnpm lint` 未完成：当前环境缺少 `eslint` 可执行命令（`eslint: command not found`）
- 🔄 后续建议：补充 `src-proxy/backend-client.ts` 的模型选择 fallback 单测
