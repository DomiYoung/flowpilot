# PRD: 路由策略 (Routing Strategy)

## 背景

FlowPilot 当前的路由逻辑仅支持按 `priority` 字段排序选择提供商，缺少策略切换和智能 fallback。参考 Quotio 的分层路由设计，需要实现：

1. **基础路由策略**：round-robin / fill-first 可切换
2. **Fallback 链**：请求失败时自动降级到下一个提供商
3. **成功路由缓存**：记住上次成功的提供商，减少探测开销

## 现状分析

| 能力 | 当前状态 | 目标 |
|------|----------|------|
| 提供商选择 | 仅按 priority 排序 | round-robin / fill-first 可切换 |
| 失败处理 | autoRetry 开关（UI 有，逻辑未实现） | 自动 fallback 到下一个提供商 |
| 成功缓存 | 无 | 缓存成功路由 60 分钟 |
| 健康检测 | failure_count 字段存在但未使用 | 基于 failure_count 自动跳过不健康提供商 |

## 用户故事

### US-1: 切换路由策略

**作为**用户，**我希望**在代理设置页选择 round-robin 或 fill-first 策略，**以便**根据使用场景灵活分配请求。

**验收标准**：
- [ ] 代理设置页显示策略选择器（Segmented Control）
- [ ] round-robin: 请求均匀分配到所有活跃提供商
- [ ] fill-first: 按 priority 顺序，优先填满高优先级提供商
- [ ] 策略切换后立即生效，存入 preferences 表
- [ ] 默认策略: fill-first
- [ ] Typecheck passes

### US-2: 自动 Fallback

**作为**用户，**我希望**请求某个提供商失败时自动尝试下一个，**以便**提高请求成功率。

**验收标准**：
- [ ] 请求失败（HTTP 429/500/502/503 或网络错误）时，自动尝试下一个活跃提供商
- [ ] 最多重试 N-1 次（N = 活跃提供商数量）
- [ ] 每次 attempt 记录到 request_attempts 表
- [ ] 失败提供商的 failure_count +1
- [ ] UI 显示 fallback 路径（RequestDetailPage 已有 attempts 展示）
- [ ] Typecheck passes

### US-3: 成功路由缓存

**作为**用户，**我希望**系统记住上次成功的提供商，**以便**减少不必要的失败探测。

**验收标准**：
- [ ] 请求成功后，缓存 `model → provider` 映射
- [ ] 缓存有效期 60 分钟
- [ ] 下次相同模型请求优先使用缓存的提供商
- [ ] 缓存过期后回到正常策略选择
- [ ] 缓存存储在内存中（proxy sidecar 进程内），不持久化
- [ ] Typecheck passes

### US-4: 提供商健康管理

**作为**用户，**我希望**连续失败的提供商被自动跳过，**以便**避免浪费时间在不可用的提供商上。

**验收标准**：
- [ ] failure_count >= 3 的提供商自动标记为 unhealthy，路由时跳过
- [ ] 每 10 分钟对 unhealthy 提供商发送探测请求
- [ ] 探测成功则重置 failure_count，恢复为 healthy
- [ ] 提供商健康监控卡片显示实时状态（ProxySettingsPage 已有）
- [ ] Typecheck passes

## Non-Goals

- 不实现 Virtual Model（Quotio 的虚拟模型映射），当前 FlowPilot 的 capability-based routing 已覆盖此需求
- 不实现跨设备策略同步
- 不实现按 token 用量的配额管理

## 技术方案

### 数据模型

```sql
-- preferences 表新增
INSERT INTO preferences (key, value) VALUES ('routing_strategy', 'fill-first');
-- 可选值: 'round-robin' | 'fill-first'
```

accounts 表已有 `priority`, `failure_count`, `is_active` 字段，无需新增。

### 架构分层

```
┌─────────────────────────────────────────────┐
│  前端 (React)                                │
│  ProxySettingsPage: 策略选择器               │
│  RoutingPage: 路由规则配置                   │
│  AccountsPage: 提供商管理                    │
└──────────────────┬──────────────────────────┘
                   │ IPC (Tauri Command)
┌──────────────────▼──────────────────────────┐
│  Rust Backend (lib.rs / sidecar.rs)           │
│  - get/set routing_strategy                  │
│  - 提供商列表 + 健康状态                     │
└──────────────────┬──────────────────────────┘
                   │ HTTP (localhost)
┌──────────────────▼──────────────────────────┐
│  Proxy Sidecar (Bun)                         │
│  - 路由策略执行引擎                          │
│  - round-robin / fill-first 算法             │
│  - fallback 链执行                           │
│  - 成功路由缓存 (内存, 60min TTL)            │
│  - failure_count 更新                        │
└─────────────────────────────────────────────┘
```

### 路由算法伪代码

```typescript
function selectProvider(model: string, strategy: Strategy, providers: Provider[]): Provider {
  const healthy = providers.filter(p => p.is_active && p.failure_count < 3);

  // 1. 检查成功缓存
  const cached = routeCache.get(model);
  if (cached && !cached.expired) {
    const cachedProvider = healthy.find(p => p.id === cached.providerId);
    if (cachedProvider) return cachedProvider;
  }

  // 2. 按策略选择
  if (strategy === 'fill-first') {
    // 按 priority 升序，选第一个健康的
    return healthy.sort((a, b) => a.priority - b.priority)[0];
  }

  // round-robin
  const index = requestCounter++ % healthy.length;
  return healthy.sort((a, b) => a.priority - b.priority)[index];
}

function handleRequest(req): Response {
  const providers = getActiveProviders();
  let lastError: Error;

  for (let i = 0; i < providers.length; i++) {
    const provider = i === 0
      ? selectProvider(req.model, strategy, providers)
      : getNextFallback(providers, lastUsed);

    try {
      const res = await forward(req, provider);
      routeCache.set(req.model, { providerId: provider.id, ts: Date.now() });
      provider.failure_count = 0;
      return res;
    } catch (err) {
      provider.failure_count++;
      recordAttempt(req.id, provider, err);
      lastError = err;
    }
  }

  throw lastError;
}
```

### 前端改动

| 文件 | 改动 |
|------|------|
| `ProxySettingsPage.tsx` | 新增策略选择器（Segmented Control: round-robin / fill-first） |
| `useProxy.ts` | 新增 `getStrategy()` / `setStrategy()` |
| `lib/db.ts` | 读写 preferences 表的 routing_strategy |

### Proxy Sidecar 改动

| 文件 | 改动 |
|------|------|
| `src-proxy/router.ts` (新建) | 路由策略引擎：selectProvider + fallback + cache |
| `src-proxy/server.ts` | 集成路由引擎，替换当前的简单 priority 排序 |

## 实施计划

| Phase | 任务 | 依赖 |
|-------|------|------|
| 1 | 前端策略选择器 UI + preferences 读写 | 无 |
| 2 | Proxy sidecar 路由引擎（round-robin + fill-first） | Phase 1 |
| 3 | Fallback 链执行 + attempt 记录 | Phase 2 |
| 4 | 成功路由缓存（60min TTL） | Phase 2 |
| 5 | 提供商健康管理（failure_count + 自动探测） | Phase 3 |

## 风险

| 风险 | 缓解 |
|------|------|
| round-robin 在提供商性能差异大时不均衡 | fill-first 作为默认策略 |
| 缓存导致流量集中在单个提供商 | 缓存仅 60 分钟，过期后重新选择 |
| fallback 增加总延迟 | 设置单次请求超时 30s，总超时 90s |
