# FlowPilot 架构审核报告 (ADR)

> 审核日期: 2026-02-15
> 审核范围: 7 个关键设计点
> 综合评分: 4.0 / 5.0

## 审核结论摘要

| ADR | 主题 | 评估 | 关键建议 |
|-----|------|------|---------|
| 001 | 用户身份识别 | ⚠️ 需改进 | 推荐方案 B: UUID 存 SQLite，格式 `{platform}-{uuid}` |
| 002 | 前后端数据流 | ✅ 良 | TanStack Query 分层策略 + 离线模式需补充 |
| 003 | Proxy Sidecar | ⚠️ 有风险 | 崩溃恢复(指数退避) + 端口冲突检测 + `bun build --compile` |
| 004 | 配置文件安全 | ⚠️ 需改进 | Advisory Lock + 原子写入 + 写前备份(保留20版本) |
| 005 | 共享 API 设计 | ⚠️ 有改进空间 | API Key AES-256 加密 + JWT 鉴权 + URL 版本前缀 |
| 006 | 主题+字体 | ✅ 优 | class-based dark + data-attr font-size，三档足够 |
| 007 | 数据模型 | ⚠️ 有优化空间 | 增加索引 + synced 字段 + JSON breakdown 字段 |

## 优先修改建议

| 优先级 | 改进项 | 说明 |
|--------|--------|------|
| P0 | API Key 加密 | shared_accounts 的 api_key 必须 AES-256 加密存储 |
| P0 | Sidecar 崩溃恢复 | 指数退避重启 (1s→2s→4s)，最大 3 次/5 分钟 |
| P1 | 离线模式 | 上报队列 + 远程数据缓存 + 降级提示 |
| P1 | 文件锁机制 | .flowpilot.lock + 原子 rename 写入 |
| P2 | 端口冲突 | 启动前 TcpListener::bind 检测 + 自动寻找可用端口 |
| P2 | JWT 鉴权 | 替换简单 token，设备 ID 绑定，7 天有效期 |
| P3 | 日志轮转 | 7 天保留 + 前端查看入口 |

## 关键架构决策

### 设备 ID: UUID 存 SQLite (方案 B)
- 格式: `{platform}-{short_uuid}` 如 `macos-a1b2c3d4`
- 首次启动写入 preferences 表
- 支持用户自定义 device_name

### 双数据源状态管理
- TanStack Query v5，queryKey 前缀区分: `['local', ...]` vs `['team', ...]`
- 本地 staleTime: 5s，远程 staleTime: 60s
- 不在同一 query 混合本地和远程数据

### Proxy Sidecar 分发
- 推荐 `bun build --compile` 编译为独立可执行文件
- 或将 bun binary 打包到 Tauri resources/ 目录

### 账号模型: apiFormat + authType 双维度配置
- `apiFormat`: `"anthropic"` | `"openai"` — 决定请求体格式和 endpoint
- `authType`: `"api-key"` | `"bearer"` — 决定认证 header 格式
- 覆盖场景: api5.ai (Anthropic 格式 + Bearer 认证)、cursorhub (OpenAI 格式 + Bearer)
- 本地 accounts 表和共享 shared_accounts 表都需要这两个字段

### 数据一致性
- proxy_requests: 本地为主，定时上报 (synced 字段)
- shared_*: 远程为主，拉取后本地缓存
- preferences: 纯本地，不同步

> 完整审核详情见架构师 agent 输出的 ADR 全文。
