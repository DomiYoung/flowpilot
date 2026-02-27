import { useQuery } from "@tanstack/react-query";
import { query } from "@/lib/db";
import type { ProxyRequest } from "@/types/database";

export interface ProxyFilters {
  backend?: string;
  success?: number;
  model?: string;
  page: number;
  pageSize: number;
}

export interface PaginatedResult {
  rows: ProxyRequest[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

async function fetchPaginated(filters: ProxyFilters): Promise<PaginatedResult> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.backend) {
    conditions.push("backend = ?");
    params.push(filters.backend);
  }
  if (filters.success !== undefined) {
    conditions.push("success = ?");
    params.push(filters.success);
  }
  if (filters.model) {
    conditions.push("model LIKE ?");
    params.push(`%${filters.model}%`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const [countRow] = await query<{ cnt: number }>(
    `SELECT count(*) as cnt FROM proxy_requests ${where}`,
    params,
  );
  const total = countRow?.cnt ?? 0;

  const offset = (filters.page - 1) * filters.pageSize;
  const rows = await query<ProxyRequest>(
    `SELECT * FROM proxy_requests ${where}
     ORDER BY COALESCE(requested_at, created_at) DESC
     LIMIT ? OFFSET ?`,
    [...params, filters.pageSize, offset],
  );

  return {
    rows,
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.ceil(total / filters.pageSize),
  };
}

async function fetchBackendOptions(): Promise<string[]> {
  const rows = await query<{ backend: string }>(
    "SELECT DISTINCT COALESCE(backend, 'unknown') as backend FROM proxy_requests ORDER BY backend",
  );
  return rows.map((r) => r.backend);
}

async function fetchModelOptions(): Promise<string[]> {
  const rows = await query<{ model: string }>(
    "SELECT DISTINCT model FROM proxy_requests WHERE model IS NOT NULL ORDER BY model",
  );
  return rows.map((r) => r.model);
}

export function useProxyRequestsPaginated(filters: ProxyFilters): {
  result: PaginatedResult;
  isLoading: boolean;
} {
  const paginatedQuery = useQuery({
    queryKey: ["local", "proxy-requests-paginated", filters],
    queryFn: () => fetchPaginated(filters),
  });

  return {
    result: paginatedQuery.data ?? {
      rows: [],
      total: 0,
      page: 1,
      pageSize: filters.pageSize,
      totalPages: 0,
    },
    isLoading: paginatedQuery.isLoading,
  };
}

export function useFilterOptions(): {
  backends: string[];
  models: string[];
  isLoading: boolean;
} {
  const backendsQuery = useQuery({
    queryKey: ["local", "filter-backends"],
    queryFn: fetchBackendOptions,
  });
  const modelsQuery = useQuery({
    queryKey: ["local", "filter-models"],
    queryFn: fetchModelOptions,
  });

  return {
    backends: backendsQuery.data ?? [],
    models: modelsQuery.data ?? [],
    isLoading: backendsQuery.isLoading || modelsQuery.isLoading,
  };
}
