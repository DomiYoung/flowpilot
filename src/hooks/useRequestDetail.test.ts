import { renderHook, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { query } from "@/lib/db";
import { useRequestDetail } from "./useRequestDetail";

vi.mock("@/lib/db", () => ({
  query: vi.fn(),
  execute: vi.fn(),
  getDb: vi.fn(),
  getPreference: vi.fn(),
  setPreference: vi.fn(),
}));

const mockedQuery = vi.mocked(query);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useRequestDetail", () => {
  it("loads detail and attempts for UUID requestId", async () => {
    const requestId = "550e8400-e29b-41d4-a716-446655440000";

    mockedQuery
      .mockResolvedValueOnce([
        {
          id: requestId,
          account_id: "acc_1",
          model: "claude-3-5-sonnet",
          input_tokens: 10,
          output_tokens: 20,
          latency_ms: 120,
          status_code: 200,
          error_message: null,
          synced: 0,
          backend: "anthropic",
          route_type: "fill-first",
          reason: null,
          tool_names: null,
          ttfb_ms: 50,
          success: 1,
          stream: 0,
          cache_write_tokens: 0,
          cache_read_tokens: 0,
          cost_usd: 0,
          request_id: requestId,
          actual_model: null,
          task_type: "default",
          requested_at: "2026-02-16T00:00:00Z",
          created_at: "2026-02-16T00:00:00Z",
        },
      ] as never)
      .mockResolvedValueOnce([
        {
          request_id: requestId,
          request_body: "{\"model\":\"claude-3-5-sonnet\"}",
          response_body: "{\"id\":\"resp_1\"}",
          request_headers: null,
          response_headers: null,
          task_type: "default",
          backend_url: "https://api.anthropic.com/v1/messages",
          created_at: "2026-02-16T00:00:01Z",
        },
      ] as never)
      .mockResolvedValueOnce([
        {
          id: 1,
          request_id: requestId,
          attempt_order: 1,
          backend_name: "anthropic",
          backend_url: "https://api.anthropic.com/v1/messages",
          status_code: 200,
          latency_ms: 120,
          error_body: null,
          success: 1,
          created_at: "2026-02-16T00:00:01Z",
        },
      ] as never);

    const { result } = renderHook(() => useRequestDetail(requestId));

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.request?.id).toBe(requestId);
    expect(result.current.detail).not.toBeNull();
    expect(result.current.attempts).toHaveLength(1);

    expect(mockedQuery).toHaveBeenNthCalledWith(
      1,
      "SELECT * FROM proxy_requests WHERE id = ?",
      [requestId],
    );
    expect(mockedQuery).toHaveBeenNthCalledWith(
      2,
      "SELECT * FROM request_details WHERE request_id = ?",
      [requestId],
    );
    expect(mockedQuery).toHaveBeenNthCalledWith(
      3,
      "SELECT * FROM request_attempts WHERE request_id = ? ORDER BY attempt_order ASC",
      [requestId],
    );
  });

  it("falls back to raw UUID when request_id is null", async () => {
    const requestId = "550e8400-e29b-41d4-a716-446655440000";

    mockedQuery
      .mockResolvedValueOnce([
        {
          id: requestId,
          account_id: "acc_1",
          model: "claude-3-5-sonnet",
          input_tokens: 10,
          output_tokens: 20,
          latency_ms: 120,
          status_code: 200,
          error_message: null,
          synced: 0,
          backend: "anthropic",
          route_type: "fill-first",
          reason: null,
          tool_names: null,
          ttfb_ms: 50,
          success: 1,
          stream: 0,
          cache_write_tokens: 0,
          cache_read_tokens: 0,
          cost_usd: 0,
          request_id: null,
          actual_model: null,
          task_type: "default",
          requested_at: "2026-02-16T00:00:00Z",
          created_at: "2026-02-16T00:00:00Z",
        },
      ] as never)
      .mockResolvedValueOnce([] as never)
      .mockResolvedValueOnce([] as never);

    const { result } = renderHook(() => useRequestDetail(requestId));

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockedQuery).toHaveBeenNthCalledWith(
      2,
      "SELECT * FROM request_details WHERE request_id = ?",
      [requestId],
    );
    expect(mockedQuery).toHaveBeenNthCalledWith(
      3,
      "SELECT * FROM request_attempts WHERE request_id = ? ORDER BY attempt_order ASC",
      [requestId],
    );
  });

});
