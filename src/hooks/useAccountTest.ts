import { useCallback, useState } from "react";
import { execute } from "@/lib/db";
import { testAccountConnection } from "@/lib/proxy-client";
import type { TestResult } from "@/lib/proxy-client";
import type { Account } from "@/types/database";
import { useQueryClient } from "@tanstack/react-query";

export type TestStatus = "idle" | "testing" | "success" | "error";

export interface AccountTestState {
  status: TestStatus;
  result: TestResult | null;
}

async function insertProxyRequest(account: Account, result: TestResult): Promise<void> {
  const requestId = crypto.randomUUID();
  await execute(
    `INSERT INTO proxy_requests (
      id, account_id, model, input_tokens, output_tokens,
      latency_ms, status_code, error_message, synced, created_at,
      backend, route_type, stream, success, request_id, requested_at
    ) VALUES (?, ?, ?, 0, 0, ?, ?, ?, 0, datetime('now'), ?, ?, ?, ?, ?, ?)`,
    [
      requestId,
      account.id,
      result.model,
      result.latencyMs,
      result.statusCode,
      result.errorMessage,
      account.name,
      "account-test",
      0,
      result.success ? 1 : 0,
      requestId,
      new Date().toISOString(),
    ],
  );
}

export function useAccountTest(): {
  states: Map<string, AccountTestState>;
  test: (account: Account) => Promise<void>;
} {
  const [states, setStates] = useState<Map<string, AccountTestState>>(new Map());
  const queryClient = useQueryClient();

  const test = useCallback(async (account: Account) => {
    setStates((prev) => {
      const next = new Map(prev);
      next.set(account.id, { status: "testing", result: null });
      return next;
    });

    try {
      const result = await testAccountConnection(account);

      await insertProxyRequest(account, result);
      await queryClient.invalidateQueries({ queryKey: ["local", "proxy-requests"] });

      setStates((prev) => {
        const next = new Map(prev);
        next.set(account.id, {
          status: result.success ? "success" : "error",
          result,
        });
        return next;
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      setStates((prev) => {
        const next = new Map(prev);
        next.set(account.id, {
          status: "error",
          result: { success: false, statusCode: null, latencyMs: 0, errorMessage, model: null },
        });
        return next;
      });
    }
  }, [queryClient]);

  return { states, test };
}
