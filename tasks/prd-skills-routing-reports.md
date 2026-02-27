# PRD: 补全 Skills / Routing / Reports 页面

## US-005: 技能管理 (SkillsPage)
**作为** FlowPilot 用户
**我想要** 查看和管理所有 Claude Code Skills/Agents
**以便** 了解技能使用情况并快速配置

验收标准:
- [x] 搜索框 + "添加技能"按钮
- [x] 技能卡片列表 (图标/状态徽章/名称/描述/项目归属/调用次数)
- [x] 每张卡片有"编辑"和"详情"操作
- [x] 底部"配置新技能" CTA 卡片
- [ ] 数据来源: 本地 skills 表 (读取 .claude/skills/ 目录)

## US-006: 路由配置 (RoutingPage)
**作为** FlowPilot 用户
**我想要** 可视化编辑请求路由规则
**以便** 控制不同类型请求分发到哪些后端

验收标准:
- [x] 路由规则列表 (能力标签 → 后端序列)
- [x] 添加/删除路由规则
- [x] 高级设置: 失败自动重试开关
- [x] 保存/取消按钮
- [x] 数据来源: preferences 表 routing_rules key

## US-007: 数据分析 (ReportsPage)
**作为** FlowPilot 用户
**我想要** 查看周度效率报告
**以便** 了解 AI 辅助带来的生产力提升

验收标准:
- [x] KPI 英雄区 (本周节省时间 + 等效工作日)
- [x] 每日节省时间柱状图 (周一~周日)
- [x] 任务类型分布 (Coding/Writing/Research)
- [x] AI 技能排行 (Top 3, 含调用次数)
- [x] 模型效率表 (模型名/速度/成功率)
- [x] 周环比提升趋势
- [x] 数据来源: proxy_requests 聚合统计
