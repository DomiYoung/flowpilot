import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import {
  useDashboardStats,
  useCostTrend,
  useBackendDist,
} from "./useDashboardStats";

const mockQuery = vi.fn();
vi.mock("@/lib/db", () => ({
  query: (...args: unknown[]) => mockQuery(...args),
  execute: vi.fn(),
  getDb: vi.fn(),
  getPreference: vi.fn(),
  setPreference: vi.fn(),
}));

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useDashboardStats", () => {
  it("returns aggregated stats from five SQL queries", async () => {
    mockQuery
      .mockResolvedValueOnce([{ cnt: 42 }])
      .mockResolvedValueOnce([{ total: 15000 }])
      .mockResolvedValueOnce([{ total: 3.75 }])
      .mockResolvedValueOnce([{ avg_ms: 812.6 }])
      .mockResolvedValueOnce([{ cnt: 38 }]);

    const { result } = renderHook(() => useDashboardStats(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.stats).toEqual({
      totalRequests: 42,
      totalTokens: 15000,
      totalCost: 3.75,
      avgLatency: 813,
      successCount: 38,
    });

    expect(mockQuery).toHaveBeenCalledTimes(5);
    expect(mockQuery.mock.calls[0][0]).toContain("count(*)");
    expect(mockQuery.mock.calls[1][0]).toContain("sum(input_tokens + output_tokens)");
    expect(mockQuery.mock.calls[2][0]).toContain("sum(cost_usd)");
    expect(mockQuery.mock.calls[3][0]).toContain("avg(latency_ms)");
    expect(mockQuery.mock.calls[4][0]).toContain("success = 1");
  });

  it("handles empty/null results and returns zeros", async () => {
    mockQuery
      .mockResolvedValueOnce([undefined])
      .mockResolvedValueOnce([undefined])
      .mockResolvedValueOnce([undefined])
      .mockResolvedValueOnce([undefined])
      .mockResolvedValueOnce([undefined]);

    const { result } = renderHook(() => useDashboardStats(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.stats).toEqual({
      totalRequests: 0,
      totalTokens: 0,
      totalCost: 0,
      avgLatency: 0,
      successCount: 0,
    });
  });

  it("returns default stats while loading", () => {
    mockQuery.mockReturnValue(new Promise(() => {})); // never resolves

    const { result } = renderHook(() => useDashboardStats(), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.stats).toEqual({
      totalRequests: 0,
      totalTokens: 0,
      totalCost: 0,
      avgLatency: 0,
      successCount: 0,
    });
  });
});

describe("useCostTrend", () => {
  it("passes correct SQL with day parameter", async () => {
    mockQuery.mockResolvedValueOnce([
      { day: "2025-06-01", cost: 1.5 },
      { day: "2025-06-02", cost: 2.3 },
    ]);

    const { result } = renderHook(() => useCostTrend(7), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data).toEqual([
      { day: "2025-06-01", cost: 1.5 },
      { day: "2025-06-02", cost: 2.3 },
    ]);

    expect(mockQuery).toHaveBeenCalledOnce();
    const [sql, params] = mockQuery.mock.calls[0];
    expect(sql).toContain("date('now', ?)");
    expect(sql).toContain("GROUP BY day ORDER BY day ASC");
    expect(params).toEqual(["-7 days"]);
  });

  it("returns empty array while loading", () => {
    mockQuery.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useCostTrend(30), {
      wrapper: createWrapper(),
    });

    expect(result.current.data).toEqual([]);
    expect(result.current.isLoading).toBe(true);
  });

  it("uses different day values correctly", async () => {
    mockQuery.mockResolvedValueOnce([]);

    const { result } = renderHook(() => useCostTrend(30), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockQuery.mock.calls[0][1]).toEqual(["-30 days"]);
  });
});

describe("useBackendDist", () => {
  it("groups by backend correctly", async () => {
    mockQuery.mockResolvedValueOnce([
      { backend: "anthropic-main", count: 100 },
      { backend: "openai-fallback", count: 25 },
    ]);

    const { result } = renderHook(() => useBackendDist(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data).toEqual([
      { backend: "anthropic-main", count: 100 },
      { backend: "openai-fallback", count: 25 },
    ]);

    expect(mockQuery).toHaveBeenCalledOnce();
    const [sql] = mockQuery.mock.calls[0];
    expect(sql).toContain("GROUP BY backend");
    expect(sql).toContain("ORDER BY count DESC");
    expect(sql).toContain("COALESCE(backend, 'unknown')");
  });

  it("returns empty array while loading", () => {
    mockQuery.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useBackendDist(), {
      wrapper: createWrapper(),
    });

    expect(result.current.data).toEqual([]);
    expect(result.current.isLoading).toBe(true);
  });
});
