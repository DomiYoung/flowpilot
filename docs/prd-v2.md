# FlowPilot v2 — 产品重设计 PRD

> 版本: v2.0 | 日期: 2026-02-16
> 设计原则: 苹果式减法 — 每个入口对应一个明确的用户意图

---

## 1. 设计诊断：当前问题

### 1.1 菜单膨胀
当前 16 个页面、4 个菜单组，但：
- **概览** 和 **状态监控** 都展示请求数据，职责重叠
- **数据分析** 和 **对话统计** 都是分析，分散在不同组
- **团队排行/荣誉墙/团队分析/团队动态** 4 个页面全是 mock 数据，无真实数据源
- **技能管理/MCP 服务** 是配置类功能，却放在"系统配置"组里和"数据分析"并列

### 1.2 用户意图不清晰
用户打开 FlowPilot 只有三种意图：
1. **看大盘** — "我今天/这周花了多少钱？哪个模型用得最多？"
2. **管配置** — "加个账号 / 改个路由 / 看看 Skills"
3. **查问题** — "刚才那个请求为什么失败了？"

当前菜单无法让用户一眼找到对应入口。

---

## 2. 新信息架构

### 2.1 设计原则
- **三大区域**：看（Insights）、管（Manage）、查（Inspect）
- **一级入口 ≤ 8 个**：超过 8 个人脑无法快速扫描
- **砍掉 mock 页面**：没有真实数据的页面不上菜单，等数据源就绪再加
- **合并同类项**：分析类页面合并，配置类页面合并

### 2.2 新菜单结构

```
┌─ 概览                    /dashboard        ← 大盘 KPI + 快捷入口
│
├─ 代理
│  ├─ 请求日志             /requests         ← 原 ProxyPage，核心查问题入口
│  ├─ 后端管理             /backends         ← 原 AccountsPage + 路由配置合并
│  └─ 代理设置             /proxy-settings   ← 代理启停 + 规划模式开关
│
├─ 分析
│  ├─ 用量分析             /usage            ← 成本/Token/模型 深度分析
│  └─ 对话统计             /conversations    ← 扫描本地对话文件
│
├─ 工具箱
│  ├─ Skills               /skills           ← 技能扫描
│  ├─ MCP 服务             /mcp              ← MCP 管理
│  └─ 提示词库             /prompts          ← 原 SharedLibraryPage
│
└─ 设置                    (Dialog)          ← 主题/字体/备份/关于
```

**从 16 → 9 个入口**（含设置弹窗），每个都有真实数据支撑。

### 2.3 砍掉的页面及理由

| 原页面 | 处理 | 理由 |
|--------|------|------|
| LeaderboardPage | 🗑 移除 | 全 mock 数据，无真实数据源 |
| HonorWallPage | 🗑 移除 | 全 mock 数据 |
| TeamAnalyticsPage | 🗑 移除 | 全 mock 数据，等内网 API 就绪再加 |
| ActivityFeedPage | 🗑 移除 | 全 mock 数据 |
| ReportsPage | 🔀 合并到用量分析 | 周报数据和用量分析是同一数据源 |
| ConfigCenterPage | 🔀 合并到设置弹窗 | 配置备份是低频操作，不需要独立页面 |
| RoutingPage | 🔀 合并到后端管理 | 路由规则和后端账号强关联，放一起更自然 |

### 2.4 合并/重构的页面

| 新页面 | 来源 | 变化 |
|--------|------|------|
| 概览 Dashboard | 原 DashboardPage | 去掉请求表格，加快捷入口卡片 |
| 请求日志 | 原 ProxyPage | 去掉代理启停控制（移到代理设置），专注请求查看 |
| 后端管理 | AccountsPage + RoutingPage | 账号列表 + 路由规则在同一页，Tab 切换 |
| 代理设置 | 新建 | 代理启停 + 端口配置 + 规划模式开关 |
| 用量分析 | ReportsPage 重构 | 深度分析：成本明细、模型对比、后端性能、趋势 |

---

## 3. 各页面详细设计

### 3.1 概览 Dashboard (`/dashboard`)

**用户意图**: "一眼看全局"

**内容**:
```
┌─────────────────────────────────────────────┐
│  4 个 KPI 卡片（一行）                        │
│  [总请求] [总Token] [总成本] [成功率]          │
├─────────────────────────────────────────────┤
│  成本趋势图 (7天/30天切换)     │ 后端分布饼图  │
│  AreaChart                    │ 横向条形图    │
├─────────────────────────────────────────────┤
│  3 个快捷入口卡片（一行）                      │
│  [📋 请求日志 →] [📊 用量分析 →] [🔧 后端管理 →] │
└─────────────────────────────────────────────┘
```

**不展示**: 请求列表（那是请求日志页的事）

**数据接口**:
- `useDashboardStats()` — 已有
- `useCostTrend(days)` — 已有
- `useBackendDist()` — 已有

---

### 3.2 请求日志 (`/requests`)

**用户意图**: "查问题 — 刚才那个请求怎么了？"

**内容**:
```
┌─────────────────────────────────────────────┐
│  筛选栏: [后端▾] [状态▾] [模型▾] [时间范围▾]   │
├─────────────────────────────────────────────┤
│  请求表格（分页）                              │
│  时间 | 模型 | 后端 | Input | Output | 成本    │
│  | 延迟 | TTFB | 状态                         │
│  点击行 → /requests/:id 详情页                 │
├─────────────────────────────────────────────┤
│  分页控件                                     │
└─────────────────────────────────────────────┘
```

**子页面**: `/requests/:id` — 请求详情（已有 RequestDetailPage）

**数据接口**:
- `useProxyRequestsPaginated(filters)` — 已有
- `useFilterOptions()` — 已有
- `useRequestDetail(id)` — 已有

---

### 3.3 后端管理 (`/backends`)

**用户意图**: "管理我的 AI 账号和路由规则"

**内容**: 两个 Tab
```
┌─ [账号列表] [路由规则] ─────────────────────┐
│                                             │
│  Tab 1: 账号列表                             │
│  ┌──────────────────────────────────────┐   │
│  │ 账号卡片 (name, provider, status)     │   │
│  │ [测试连接] [编辑] [启用/禁用]          │   │
│  └──────────────────────────────────────┘   │
│  [+ 添加账号] 按钮                           │
│                                             │
│  Tab 2: 路由规则                             │
│  ┌──────────────────────────────────────┐   │
│  │ 能力 → 后端序列 映射表                 │   │
│  │ reasoning → [claude-main, like-ai]    │   │
│  │ coding → [codex-proxy, claude-main]   │   │
│  └──────────────────────────────────────┘   │
│  自动重试开关                                │
└─────────────────────────────────────────────┘
```

**数据接口**:
- `useAccounts()` — 已有
- `useAccountTest()` — 已有
- `useRoutingRules()` — 已有

---

### 3.4 代理设置 (`/proxy-settings`)

**用户意图**: "启停代理 / 切换模式"

**内容**:
```
┌─────────────────────────────────────────────┐
│  代理状态卡片                                 │
│  [● Running on :8765]  [停止代理]             │
│  端口 | 运行模式 | 总请求数                    │
├─────────────────────────────────────────────┤
│  后端健康监控                                 │
│  每个后端: 延迟 | 成功率 | 状态 badge          │
├─────────────────────────────────────────────┤
│  规划模式                                     │
│  [基础模式 ○ ● 规划模式]                      │
│  说明文字 + 能力标签配置入口                    │
└─────────────────────────────────────────────┘
```

**数据接口**:
- `useProxy()` — 已有
- `usePlanningMode()` — 已有
- 后端健康: 从 `proxy_requests` 聚合（已有 fetchBackendHealth）

---

### 3.5 用量分析 (`/usage`)

**用户意图**: "深挖数据 — 钱花在哪了？哪个模型性价比高？"

**内容**:
```
┌─────────────────────────────────────────────┐
│  时间范围选择: [今天] [7天] [30天] [自定义]     │
├─────────────────────────────────────────────┤
│  4 个 KPI: 总成本 | 总Token | 缓存命中率 | 请求数│
├─────────────────────────────────────────────┤
│  成本趋势 (AreaChart, 按天)                   │
│  可切换: 成本 / Token量 / 请求数               │
├──────────────────────┬──────────────────────┤
│  模型效率对比          │  后端性能对比          │
│  表格:                │  表格:                │
│  模型 | 请求数 | 速度  │  后端 | 延迟 | 成功率  │
│  | 成功率 | 单价       │  | P50 | P95          │
├──────────────────────┴──────────────────────┤
│  成本明细                                     │
│  按模型分组的成本饼图 + 按后端分组的成本饼图      │
├─────────────────────────────────────────────┤
│  周环比                                       │
│  本周 vs 上周: 成本变化 | Token变化 | 请求变化   │
└─────────────────────────────────────────────┘
```

**数据接口** (需要新增/重构):
- `useUsageStats(dateRange)` — 新建，替代 useReportStats
  - 总成本、总Token、缓存命中率、请求数
  - 按天聚合的趋势数据
  - 按模型分组的效率数据
  - 按后端分组的性能数据
  - 周环比计算

SQL 查询示例:
```sql
-- 按模型的效率对比
SELECT model,
  count(*) as requests,
  avg(CASE WHEN latency_ms > 0 AND output_tokens > 0
    THEN output_tokens * 1000.0 / latency_ms ELSE 0 END) as tokens_per_sec,
  sum(success) * 100.0 / count(*) as success_rate,
  sum(cost_usd) as total_cost,
  sum(cost_usd) / NULLIF(sum(input_tokens + output_tokens), 0) * 1000000 as cost_per_mtok
FROM proxy_requests
WHERE requested_at >= ?
GROUP BY model ORDER BY requests DESC;

-- 按后端的性能对比 (含 P50/P95)
SELECT backend,
  count(*) as requests,
  avg(latency_ms) as avg_latency,
  -- SQLite 没有 PERCENTILE，用子查询近似
  sum(success) * 100.0 / count(*) as success_rate,
  sum(cost_usd) as total_cost
FROM proxy_requests
WHERE requested_at >= ?
GROUP BY backend ORDER BY requests DESC;

-- 缓存命中率
SELECT
  sum(cache_read_tokens) * 1.0 / NULLIF(sum(input_tokens), 0) as cache_hit_rate
FROM proxy_requests WHERE requested_at >= ?;
```

---

### 3.6 对话统计 (`/conversations`)

**用户意图**: "看看我所有 AI 工具的总消耗"

保持现有设计不变，已经很好。扫描 Claude/Codex/Gemini 本地文件。

**数据接口**: `useConversationStats()` — 已有

---

### 3.7 Skills (`/skills`)

保持现有设计不变。扫描本地 Skills 文件。

**数据接口**: `useSkills()` — 已有

---

### 3.8 MCP 服务 (`/mcp`)

保持现有设计不变。MCP Server 管理。

**数据接口**: `useMcpServers()` — 已有

---

### 3.9 提示词库 (`/prompts`)

**用户意图**: "管理和分享提示词"

保持现有 SharedLibraryPage 设计，路由改为 `/prompts`。

**数据接口**: `useSharedPrompts()` — 已有

---

### 3.10 设置 (Dialog)

**用户意图**: "改主题 / 备份配置"

弹窗形式，不占菜单位。内容:
- 外观: 主题切换 + 字体大小
- 备份: 配置备份/恢复（原 ConfigCenterPage 功能）
- 关于: 版本号 + 设备 ID

**数据接口**:
- `useTheme()` — 已有
- `useFontSize()` — 已有
- `useConfigCenter()` — 已有

---

## 4. 数据接口汇总

### 4.1 已有接口（直接复用）

| Hook | 页面 | 状态 |
|------|------|------|
| `useDashboardStats` | 概览 | ✅ |
| `useCostTrend` | 概览 | ✅ |
| `useBackendDist` | 概览 | ✅ |
| `useProxyRequestsPaginated` | 请求日志 | ✅ |
| `useFilterOptions` | 请求日志 | ✅ |
| `useRequestDetail` | 请求详情 | ✅ |
| `useAccounts` | 后端管理 | ✅ |
| `useAccountTest` | 后端管理 | ✅ |
| `useRoutingRules` | 后端管理 | ✅ |
| `useProxy` | 代理设置 | ✅ |
| `usePlanningMode` | 代理设置 | ✅ |
| `useConversationStats` | 对话统计 | ✅ |
| `useSkills` | Skills | ✅ |
| `useMcpServers` | MCP 服务 | ✅ |
| `useSharedPrompts` | 提示词库 | ✅ |
| `useTheme` | 设置 | ✅ |
| `useFontSize` | 设置 | ✅ |
| `useConfigCenter` | 设置 | ✅ |

### 4.2 需要新建的接口

| Hook | 页面 | 说明 |
|------|------|------|
| `useUsageStats(dateRange)` | 用量分析 | 替代 useReportStats，更完整的分析数据 |

### 4.3 可删除的接口

| Hook | 理由 |
|------|------|
| `useReportStats` | 被 useUsageStats 替代 |
| `useProxyRequests` | 被 useProxyRequestsPaginated 替代（概览不再展示请求列表） |
| `useSyncToolRouter` | 已删除 |

---

## 5. 路由映射

| 路由 | 页面组件 | 新/改/保留 |
|------|----------|-----------|
| `/dashboard` | DashboardPage | 改（去掉请求表格） |
| `/requests` | RequestsPage | 改（原 ProxyPage 重命名，去掉代理控制） |
| `/requests/:id` | RequestDetailPage | 保留 |
| `/backends` | BackendsPage | 新（合并 Accounts + Routing） |
| `/proxy-settings` | ProxySettingsPage | 新（代理启停 + 规划模式） |
| `/usage` | UsagePage | 新（替代 ReportsPage） |
| `/conversations` | ConversationsPage | 保留 |
| `/skills` | SkillsPage | 保留 |
| `/mcp` | McpPage | 保留 |
| `/prompts` | PromptsPage | 改（原 SharedLibraryPage 重命名） |

---

## 6. 实施计划

### Phase 1: 菜单重构 + 页面路由（30min）
- 更新 AppLayout.tsx 菜单结构
- 更新 App.tsx 路由
- 重命名/移动页面文件
- 删除 mock 页面（Leaderboard, Honor, TeamAnalytics, Activity）

### Phase 2: Dashboard 精简（20min）
- 去掉请求表格
- 加快捷入口卡片
- 去掉 useSyncToolRouter / useProxyRequests 依赖

### Phase 3: 后端管理合并（30min）
- 新建 BackendsPage，Tab 切换账号/路由
- 复用 AccountsPage + RoutingPage 的逻辑

### Phase 4: 代理设置页（20min）
- 从 ProxyPage 提取代理控制 + 后端健康
- 加规划模式开关

### Phase 5: 请求日志页（10min）
- ProxyPage 去掉代理控制部分，只保留请求表格
- 路由改为 /requests

### Phase 6: 用量分析页（40min）
- 新建 useUsageStats hook
- 新建 UsagePage（模型效率、后端性能、成本明细、周环比）

### Phase 7: 清理（10min）
- 删除废弃文件
- 更新 CLAUDE.md
- typecheck + test

---

## 7. 未来规划（等数据源就绪）

| 功能 | 前置条件 | 优先级 |
|------|----------|--------|
| 团队排行 | 内网 API + usage_reports 表 | P2 |
| 团队动态 | 内网 API + 事件系统 | P3 |
| 共享账号 | 内网 API + AES-256 加密 | P2 |
| 共享 MCP | 内网 API | P3 |
| 荣誉墙 | 内网 API + 成就系统 | P3 |
