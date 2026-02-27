# Task Plan: 路由策略 (Routing Strategy)

PRD: docs/prd-routing-strategy.md

## Phase 1: 前端策略选择器 UI
| # | Task | Status | 验证 |
|---|------|--------|------|
| 1.1 | preferences 表读写 routing_strategy | ✅ | useRoutingStrategy hook |
| 1.2 | ProxySettingsPage 添加策略 Segmented Control | ✅ | UI 可切换 |
| 1.3 | typecheck 通过 | ✅ | 0 errors |

## Phase 2: Proxy Sidecar 路由引擎
| # | Task | Status | 验证 |
|---|------|--------|------|
| 2.1 | router.ts — selectAccount (round-robin + fill-first) | ✅ | router.ts 创建 |
| 2.2 | server.ts 集成路由引擎 | ✅ | fallback 循环集成 |

## Phase 3: Fallback 链
| # | Task | Status | 验证 |
|---|------|--------|------|
| 3.1 | fallback 执行逻辑 (429/500/502/503 触发) | ✅ | isRetryableError + 循环重试 |
| 3.2 | attempt 记录到 request_attempts 表 | ✅ | recordAttempt 每次 attempt 调用 |

## Phase 4: 成功路由缓存
| # | Task | Status | 验证 |
|---|------|--------|------|
| 4.1 | RouteCache (model → providerId, 60min TTL) | ✅ | getCachedAccountId + setCachedRoute |
| 4.2 | 缓存过期后回到正常策略 | ✅ | TTL 检查 + 自动清除 |

## Phase 5: 提供商健康管理
| # | Task | Status | 验证 |
|---|------|--------|------|
| 5.1 | failure_count >= 3 自动跳过 | ✅ | getHealthyAccounts 过滤 |
| 5.2 | 健康探测 (10min 间隔) | ✅ | probeAccount + resetFailureCount |

## 进度
- Phase 1: ✅ 完成
- Phase 2: ✅ 完成
- Phase 3: ✅ 完成
- Phase 4: ✅ 完成
- Phase 5: ✅ 完成
