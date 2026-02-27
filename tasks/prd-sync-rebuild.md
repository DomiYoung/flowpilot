# PRD: 同步 tool-router 数据 + 重建 UI

## 概述

将 tool-router 的真实运营数据同步到 FlowPilot，并参考 Stitch 设计稿重建 Dashboard、Accounts、Proxy 三个核心页面。

## User Stories

### US-001: 数据同步
**作为** FlowPilot 用户
**我想要** 一键同步 tool-router 的历史数据
**以便** 在 FlowPilot 中查看完整的请求统计

验收标准:
- [x] 点击"同步 tool-router"按钮触发同步
- [x] 同步 accounts (按 name 去重 upsert)
- [x] 同步 requests (按 id 去重)
- [x] 同步 sessions (按 session_id 去重)
- [x] 同步逻辑有单元测试覆盖 (19 tests)

### US-002: Dashboard 数据展示
**作为** FlowPilot 用户
**我想要** 在 Dashboard 看到 KPI 卡片、成本趋势和后端分布
**以便** 快速了解 API 使用概况

验收标准:
- [x] 4 个 KPI 卡片 (总请求/总Token/总成本/平均延迟)
- [x] 成本趋势图 (7天/30天切换)
- [x] 后端分布进度条
- [x] 近期请求表格 (最新10条)
- [x] useDashboardStats hook 有单元测试 (8 tests)

### US-003: Accounts 表格化管理
**作为** FlowPilot 用户
**我想要** 在表格中管理所有后端账号
**以便** 高效查看和操作多个账号

验收标准:
- [x] 表格展示 (名称/厂商/Endpoint/API Key/优先级/状态/操作)
- [x] API Key 脱敏 + 显隐切换
- [x] DropdownMenu 操作 (测试/编辑/启禁用/删除)
- [x] 底部说明卡片

### US-004: Proxy 操作日志
**作为** FlowPilot 用户
**我想要** 查看完整的请求日志并支持筛选
**以便** 排查问题和分析使用模式

验收标准:
- [x] 代理状态卡 (端口/模式/请求数)
- [x] 后端健康卡片 (成功率/延迟/24h请求)
- [x] 分页请求日志 (每页20条)
- [x] 筛选 (后端/状态/模型)
- [x] useProxyRequestsPaginated hook 有单元测试 (8 tests)

## Non-Goals
- 不做实时 WebSocket 推送
- 不做跨设备数据同步
- 不做 Web 端 fallback
