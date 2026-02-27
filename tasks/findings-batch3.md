# Findings: Batch 3 — MCP 管理 + Settings + Share to Team

## 现有基础设施

### UI 组件库
已有 shadcn/ui: Dialog, Switch, Select, Input, Card, Badge, Button, Table, DropdownMenu, Tooltip, Label, Separator
缺少: Tabs (Settings 分组可用 div 替代), Checkbox (可用 Switch 替代)

### 路由 & 导航
- App.tsx: 8 个路由 (dashboard/proxy/accounts/routing/skills/team/reports/config)
- AppLayout.tsx: 4 个导航组，/config 当前跳转到 ConfigCenterPage
- 需要新增 /mcp 路由 + 侧边栏项

### Hooks 模式
- 所有 hooks 使用 @tanstack/react-query
- CRUD 模式: useAccounts (query + mutation + invalidate)
- Preferences 存储: getPreference/setPreference (JSON 序列化)
- useRoutingRules 已验证 preferences JSON 存储模式可行

## 技术决策

### US-008: MCP Server Management
- 数据存储: preferences 表 `mcp_servers` key，JSON 数组
- 每个 server: { id, name, transport: "stdio"|"sse", command, args, env, toolsCount, resourcesCount, enabled }
- 新建 hook: useMcpServers.ts (CRUD on preferences JSON)
- 新建页面: McpPage.tsx
- 路由: /mcp，侧边栏放在"系统配置"组

### US-009: Settings Dialog
- 不新建页面，改为 Dialog 组件: SettingsDialog.tsx
- 侧边栏"系统设置"改为 onClick 打开 Dialog (不再跳转 /config)
- 三个分组: 外观 / 代理 / 数据
- 复用: useTheme, useFontSize, usePlanningMode, useConfigCenter
- 新增字段: proxy_port, auto_start_proxy, usage_reporting, retention_days (存 preferences)

### US-010: Share to Team Editor
- 新建组件: ShareDialog.tsx
- SharedLibraryPage 每张卡片加"分享"按钮
- Dialog 内容: 报告预览 + 团队选择 + 隐私开关
- 分享记录存 preferences 表 `shared_items` key

## 约束
- ConfigCenterPage 保留 (作为高级配置入口)，Settings Dialog 是简化版
- MCP Server 配置为本地 mock (不实际启动 MCP 进程)
