import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { createElement } from "react";
import { execute } from "@/lib/db";
import { testAccountConnection } from "@/lib/proxy-client";
import { useAccountTest } from "./useAccountTest";

vi.mock("@/lib/db", () => ({
  query: vi.fn(),
  execute: vi.fn(),
  getDb: vi.fn(),
  getPreference: vi.fn(),
  setPreference: vi.fn(),
}));

vi.mock("@/lib/proxy-client", () => ({
  testAccountConnection: vi.fn(),
}));

const mockedExecute = vi.mocked(execute);
const mockedTestAccountConnection = vi.mocked(testAccountConnection);

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedExecute.mockResolvedValue(undefined);
});

describe("useAccountTest", () => {
  it("writes success=0 for failed account test logs", async () => {
    mockedTestAccountConnection.mockResolvedValue({
      success: false,
      statusCode: 401,
      latencyMs: 88,
      errorMessage: "401: Unauthorized",
      model: "claude-sonnet-4-20250514",
    });

    const account = {
      id: "acc_1",
      name: "anthropic-main",
      base_url: "https://api.anthropic.com",
      api_key: "key",
      api_format: "anthropic",
      auth_type: "api-key",
      target_model: "claude-sonnet-4-20250514",
      mode_models: "{}",
      provider: "anthropic",
      is_active: 1,
      sort_order: 0,
      tags: "[]",
      failure_count: 0,
      priority: 100,
    };

    const { result } = renderHook(() => useAccountTest(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.test(account);
    });

    await waitFor(() => {
      expect(mockedExecute).toHaveBeenCalledTimes(1);
    });

    const [sql, params] = mockedExecute.mock.calls[0];
    expect(sql).toContain("success");
    expect(Array.isArray(params)).toBe(true);
    expect((params as unknown[])[6]).toBe(account.name);
    expect((params as unknown[])[8]).toBe(0); // stream
    expect((params as unknown[])[9]).toBe(0); // success
  });
});
