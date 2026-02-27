import { useQuery } from "@tanstack/react-query";
import { query } from "@/lib/db";

interface ModelStat {
  model: string;
  requests: number;
  tokensPerSec: number;
  successRate: number;
  totalCost: number;
}

interface BackendStat {
  backend: string;
  requests: number;
  avgLatency: number;
  successRate: number;
  totalCost: number;
}

interface CostTrendItem {
  day: string;
  cost: number;
}

interface WeekOverWeek {
  costChange: number;
  tokenChange: number;
  requestChange: number;
}

export interface UsageData {
  totalCost: number;
  totalTokens: number;
  totalRequests: number;
  cacheHitRate: number;
  costTrend: CostTrendItem[];
  modelStats: ModelStat[];
  backendStats: BackendStat[];
  weekOverWeek: WeekOverWeek | null;
}

const EMPTY: UsageData = {
  totalCost: 0,
  totalTokens: 0,
  totalRequests: 0,
  cacheHitRate: 0,
  costTrend: [],
  modelStats: [],
  backendStats: [],
  weekOverWeek: null,
};

async function fetchUsageStats(days: number): Promise<UsageData> {
  const dateFilter = `datetime('now', '-${days} days')`;

  // KPI totals
  const [totals] = await query<{
    totalCost: number;
    totalTokens: number;
    totalRequests: number;
    cacheHitRate: number;
  }>(
    `SELECT
       COALESCE(sum(cost_usd), 0) as totalCost,
       COALESCE(sum(input_tokens + output_tokens), 0) as totalTokens,
       count(*) as totalRequests,
       COALESCE(sum(cache_read_tokens) * 1.0 / NULLIF(sum(input_tokens), 0), 0) as cacheHitRate
     FROM proxy_requests
     WHERE COALESCE(requested_at, created_at) >= ${dateFilter}`,
  );

  // Cost trend by day
  const costTrend = await query<CostTrendItem>(
    `SELECT
       date(COALESCE(requested_at, created_at)) as day,
       COALESCE(sum(cost_usd), 0) as cost
     FROM proxy_requests
     WHERE COALESCE(requested_at, created_at) >= ${dateFilter}
     GROUP BY day ORDER BY day`,
  );

  // Model efficiency
  const modelStats = await query<ModelStat>(
    `SELECT
       COALESCE(model, 'unknown') as model,
       count(*) as requests,
       avg(CASE WHEN latency_ms > 0 AND output_tokens > 0
         THEN output_tokens * 1000.0 / latency_ms ELSE 0 END) as tokensPerSec,
       sum(success) * 100.0 / count(*) as successRate,
       COALESCE(sum(cost_usd), 0) as totalCost
     FROM proxy_requests
     WHERE COALESCE(requested_at, created_at) >= ${dateFilter}
     GROUP BY model ORDER BY requests DESC`,
  );

  // Backend performance
  const backendStats = await query<BackendStat>(
    `SELECT
       COALESCE(backend, 'unknown') as backend,
       count(*) as requests,
       COALESCE(avg(latency_ms), 0) as avgLatency,
       sum(success) * 100.0 / count(*) as successRate,
       COALESCE(sum(cost_usd), 0) as totalCost
     FROM proxy_requests
     WHERE COALESCE(requested_at, created_at) >= ${dateFilter}
     GROUP BY backend ORDER BY requests DESC`,
  );

  // Week over week (only if days >= 7)
  let weekOverWeek: WeekOverWeek | null = null;
  if (days >= 7) {
    const [thisWeek] = await query<{ cost: number; tokens: number; reqs: number }>(
      `SELECT COALESCE(sum(cost_usd),0) as cost, COALESCE(sum(input_tokens+output_tokens),0) as tokens, count(*) as reqs
       FROM proxy_requests WHERE COALESCE(requested_at,created_at) >= datetime('now','-7 days')`,
    );
    const [lastWeek] = await query<{ cost: number; tokens: number; reqs: number }>(
      `SELECT COALESCE(sum(cost_usd),0) as cost, COALESCE(sum(input_tokens+output_tokens),0) as tokens, count(*) as reqs
       FROM proxy_requests WHERE COALESCE(requested_at,created_at) >= datetime('now','-14 days')
         AND COALESCE(requested_at,created_at) < datetime('now','-7 days')`,
    );
    if (thisWeek && lastWeek) {
      const safeDiv = (a: number, b: number) => (b === 0 ? 0 : (a - b) / b);
      weekOverWeek = {
        costChange: safeDiv(thisWeek.cost, lastWeek.cost),
        tokenChange: safeDiv(thisWeek.tokens, lastWeek.tokens),
        requestChange: safeDiv(thisWeek.reqs, lastWeek.reqs),
      };
    }
  }

  return {
    totalCost: totals?.totalCost ?? 0,
    totalTokens: totals?.totalTokens ?? 0,
    totalRequests: totals?.totalRequests ?? 0,
    cacheHitRate: totals?.cacheHitRate ?? 0,
    costTrend,
    modelStats,
    backendStats,
    weekOverWeek,
  };
}

export function useUsageStats(days: number) {
  const q = useQuery({
    queryKey: ["local", "usage-stats", days],
    queryFn: () => fetchUsageStats(days),
  });

  return {
    data: q.data ?? EMPTY,
    isLoading: q.isLoading,
  };
}
