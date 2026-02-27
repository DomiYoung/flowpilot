import { useQuery } from "@tanstack/react-query";
import { query } from "@/lib/db";

export interface DashboardStats {
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  avgLatency: number;
  successCount: number;
}

export interface CostTrendItem {
  day: string;
  cost: number;
}

export interface BackendDistItem {
  backend: string;
  count: number;
}

async function fetchStats(): Promise<DashboardStats> {
  const [reqCount] = await query<{ cnt: number }>(
    "SELECT count(*) as cnt FROM proxy_requests",
  );
  const [tokenSum] = await query<{ total: number }>(
    "SELECT COALESCE(sum(input_tokens + output_tokens), 0) as total FROM proxy_requests",
  );
  const [costSum] = await query<{ total: number }>(
    "SELECT COALESCE(sum(cost_usd), 0) as total FROM proxy_requests",
  );
  const [latencyAvg] = await query<{ avg_ms: number }>(
    "SELECT COALESCE(avg(latency_ms), 0) as avg_ms FROM proxy_requests WHERE success = 1 AND latency_ms > 0",
  );
  const [successSum] = await query<{ cnt: number }>(
    "SELECT count(*) as cnt FROM proxy_requests WHERE success = 1",
  );

  return {
    totalRequests: reqCount?.cnt ?? 0,
    totalTokens: tokenSum?.total ?? 0,
    totalCost: costSum?.total ?? 0,
    avgLatency: Math.round(latencyAvg?.avg_ms ?? 0),
    successCount: successSum?.cnt ?? 0,
  };
}

async function fetchCostTrend(days: number): Promise<CostTrendItem[]> {
  return query<CostTrendItem>(
    `SELECT date(COALESCE(requested_at, created_at)) as day, COALESCE(sum(cost_usd), 0) as cost
     FROM proxy_requests
     WHERE date(COALESCE(requested_at, created_at)) >= date('now', ?)
     GROUP BY day ORDER BY day ASC`,
    [`-${days} days`],
  );
}

async function fetchBackendDist(): Promise<BackendDistItem[]> {
  return query<BackendDistItem>(
    `SELECT COALESCE(backend, 'unknown') as backend, count(*) as count
     FROM proxy_requests
     GROUP BY backend
     ORDER BY count DESC`,
  );
}

export function useDashboardStats(): {
  stats: DashboardStats;
  isLoading: boolean;
} {
  const statsQuery = useQuery({
    queryKey: ["local", "dashboard-stats"],
    queryFn: fetchStats,
  });

  return {
    stats: statsQuery.data ?? { totalRequests: 0, totalTokens: 0, totalCost: 0, avgLatency: 0, successCount: 0 },
    isLoading: statsQuery.isLoading,
  };
}

export function useCostTrend(days: number): {
  data: CostTrendItem[];
  isLoading: boolean;
} {
  const trendQuery = useQuery({
    queryKey: ["local", "cost-trend", days],
    queryFn: () => fetchCostTrend(days),
  });

  return {
    data: trendQuery.data ?? [],
    isLoading: trendQuery.isLoading,
  };
}

export function useBackendDist(): {
  data: BackendDistItem[];
  isLoading: boolean;
} {
  const distQuery = useQuery({
    queryKey: ["local", "backend-dist"],
    queryFn: fetchBackendDist,
  });

  return {
    data: distQuery.data ?? [],
    isLoading: distQuery.isLoading,
  };
}
