import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { createElement } from "react";
import { query } from "@/lib/db";
import {
  useProxyRequestsPaginated,
  useFilterOptions,
} from "./useProxyRequestsPaginated";

vi.mock("@/lib/db", () => ({
  query: vi.fn(),
  execute: vi.fn(),
  getDb: vi.fn(),
  getPreference: vi.fn(),
  setPreference: vi.fn(),
}));

const mockedQuery = vi.mocked(query);

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useProxyRequestsPaginated", () => {
  it("with no filters, calls query with no WHERE clause", async () => {
    mockedQuery
      .mockResolvedValueOnce([{ cnt: 0 }])
      .mockResolvedValueOnce([]);

    const { result } = renderHook(
      () => useProxyRequestsPaginated({ page: 1, pageSize: 20 }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const countCall = mockedQuery.mock.calls[0];
    expect(countCall[0]).toBe("SELECT count(*) as cnt FROM proxy_requests ");
    expect(countCall[1]).toEqual([]);

    const selectCall = mockedQuery.mock.calls[1];
    expect(selectCall[0]).not.toContain("WHERE");
    expect(selectCall[1]).toEqual([20, 0]);
  });

  it("with backend filter, includes 'backend = ?' in SQL", async () => {
    mockedQuery
      .mockResolvedValueOnce([{ cnt: 1 }])
      .mockResolvedValueOnce([{ id: "r1" }]);

    const { result } = renderHook(
      () =>
        useProxyRequestsPaginated({
          backend: "openai",
          page: 1,
          pageSize: 10,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const countCall = mockedQuery.mock.calls[0];
    expect(countCall[0]).toContain("backend = ?");
    expect(countCall[1]).toEqual(["openai"]);
  });

  it("with success filter, includes 'success = ?' in SQL", async () => {
    mockedQuery
      .mockResolvedValueOnce([{ cnt: 0 }])
      .mockResolvedValueOnce([]);

    const { result } = renderHook(
      () =>
        useProxyRequestsPaginated({
          success: 1,
          page: 1,
          pageSize: 10,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const countCall = mockedQuery.mock.calls[0];
    expect(countCall[0]).toContain("success = ?");
    expect(countCall[1]).toEqual([1]);
  });

  it("with model filter, includes 'model LIKE ?' in SQL", async () => {
    mockedQuery
      .mockResolvedValueOnce([{ cnt: 2 }])
      .mockResolvedValueOnce([{ id: "r1" }, { id: "r2" }]);

    const { result } = renderHook(
      () =>
        useProxyRequestsPaginated({
          model: "gpt-4",
          page: 1,
          pageSize: 10,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const countCall = mockedQuery.mock.calls[0];
    expect(countCall[0]).toContain("model LIKE ?");
    expect(countCall[1]).toEqual(["%gpt-4%"]);
  });

  it("pagination offset = (page-1) * pageSize", async () => {
    mockedQuery
      .mockResolvedValueOnce([{ cnt: 50 }])
      .mockResolvedValueOnce([]);

    const { result } = renderHook(
      () => useProxyRequestsPaginated({ page: 3, pageSize: 10 }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const selectCall = mockedQuery.mock.calls[1];
    // params: [pageSize, offset] where offset = (3-1)*10 = 20
    expect(selectCall[1]).toEqual([10, 20]);
  });

  it("returns default PaginatedResult when empty", async () => {
    mockedQuery
      .mockResolvedValueOnce([{ cnt: 0 }])
      .mockResolvedValueOnce([]);

    const { result } = renderHook(
      () => useProxyRequestsPaginated({ page: 1, pageSize: 20 }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.result).toEqual({
      rows: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0,
    });
  });
});

describe("useFilterOptions", () => {
  it("fetchBackendOptions returns distinct backends", async () => {
    mockedQuery
      .mockResolvedValueOnce([{ backend: "anthropic" }, { backend: "openai" }])
      .mockResolvedValueOnce([]);

    const { result } = renderHook(() => useFilterOptions(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.backends).toEqual(["anthropic", "openai"]);

    const backendCall = mockedQuery.mock.calls[0];
    expect(backendCall[0]).toContain("SELECT DISTINCT");
    expect(backendCall[0]).toContain("backend");
  });

  it("fetchModelOptions returns distinct models", async () => {
    mockedQuery
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ model: "gpt-4" }, { model: "claude-3" }]);

    const { result } = renderHook(() => useFilterOptions(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.models).toEqual(["gpt-4", "claude-3"]);

    const modelCall = mockedQuery.mock.calls[1];
    expect(modelCall[0]).toContain("SELECT DISTINCT model");
  });
});
