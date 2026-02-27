# PRD: Batch 3 — MCP 管理 + Settings + Share to Team

## 优先级排序
1. MCP Server Management (新页面 + 路由)
2. Settings Dialog (全局设置弹窗)
3. Share to Team Editor (SharedLibraryPage 弹窗增强)

---

## US-008: MCP Server 管理
**作为** FlowPilot 用户
**我想要** 管理本地 MCP Server 配置
**以便** 扩展 AI 助手的工具能力

验收标准:
- [x] 新增 /mcp 路由 + 侧边栏导航项
- [x] MCP Server 列表卡片 (名称/状态/类型/端口)
- [x] 添加 MCP Server 弹窗 (名称/命令/参数/环境变量)
- [x] 启用/禁用/删除操作
- [x] 数据来源: preferences 表 mcp_servers key (JSON)

## US-009: Settings Dialog
**作为** FlowPilot 用户
**我想要** 在全局设置弹窗中管理应用偏好
**以便** 集中配置主题、字体、Planning Mode 等

验收标准:
- [x] 侧边栏"系统设置"点击打开 Dialog (替代跳转 /config)
- [x] 设置分组: 外观 (主题/字体大小) + 代理 (Planning Mode) + 数据 (同步/备份)
- [x] 保存即时生效
- [x] 复用现有 useTheme / useFontSize / usePlanningMode hooks

## US-010: Share to Team Editor
**作为** FlowPilot 用户
**我想要** 将提示词分享给团队
**以便** 团队成员可以复用优质提示词

验收标准:
- [x] SharedLibraryPage 每张卡片增加"分享"按钮
- [x] 点击打开 Share Dialog (选择分享范围/添加备注)
- [x] 分享记录写入 preferences 表
- [x] 分享成功后显示确认状态
