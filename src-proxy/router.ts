/**
 * Routing Engine: selects accounts based on strategy + fallback on failure.
 *
 * Strategies:
 *   - fill-first: use highest-priority account until it fails, then next
 *   - round-robin: distribute requests evenly across active accounts
 *
 * Fallback: on retryable errors (429/500/502/503/network), try next account.
 * Route Cache: remember last successful account per model for 60 minutes.
 */

import type { AccountRow } from "./types";

export type RoutingStrategy = "fill-first" | "round-robin";

const UNHEALTHY_THRESHOLD = 3;
const CACHE_TTL_MS = 60 * 60 * 1000; // 60 minutes
const RETRYABLE_STATUS_CODES = new Set([429, 500, 502, 503]);

// ── Route Cache ──────────────────────────────────────

interface CacheEntry {
  readonly accountId: string;
  readonly ts: number;
}

const routeCache = new Map<string, CacheEntry>();

export function getCachedAccountId(model: string): string | null {
  const entry = routeCache.get(model);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    routeCache.delete(model);
    return null;
  }
  return entry.accountId;
}

export function setCachedRoute(model: string, accountId: string): void {
  routeCache.set(model, { accountId, ts: Date.now() });
}

// ── Account Selection ────────────────────────────────

let roundRobinCounter = 0;

function getHealthyAccounts(accounts: readonly AccountRow[]): AccountRow[] {
  return accounts.filter(
    (a) => a.is_active === 1 && (a.failure_count ?? 0) < UNHEALTHY_THRESHOLD,
  );
}

export function selectAccount(
  accounts: readonly AccountRow[],
  strategy: RoutingStrategy,
  model: string,
  excludeIds: ReadonlySet<string> = new Set(),
): AccountRow | null {
  const healthy = getHealthyAccounts(accounts).filter((a) => !excludeIds.has(a.id));
  if (healthy.length === 0) return null;

  // 1. Check route cache
  const cachedId = getCachedAccountId(model);
  if (cachedId) {
    const cached = healthy.find((a) => a.id === cachedId);
    if (cached) return cached;
  }

  // 2. Apply strategy
  if (strategy === "fill-first") {
    return healthy[0] ?? null; // already sorted by sort_order ASC from DB
  }

  // round-robin
  const idx = roundRobinCounter % healthy.length;
  roundRobinCounter++;
  return healthy[idx] ?? null;
}

// ── Fallback Logic ───────────────────────────────────

export function isRetryableError(statusCode: number | null): boolean {
  if (statusCode === null) return true; // network error
  return RETRYABLE_STATUS_CODES.has(statusCode);
}

// ── Strategy Reader ──────────────────────────────────

export function readStrategyFromDb(db: { prepare: (sql: string) => { get: (...args: unknown[]) => unknown } }): RoutingStrategy {
  try {
    const row = db.prepare(
      "SELECT value FROM preferences WHERE key = 'routing_strategy' LIMIT 1",
    ).get() as { value: string } | undefined;
    return row?.value === "round-robin" ? "round-robin" : "fill-first";
  } catch {
    return "fill-first";
  }
}
