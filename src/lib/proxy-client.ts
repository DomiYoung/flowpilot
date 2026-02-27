import type { Account, ApiFormat, AuthType } from "@/types/database";

export interface TestResult {
  readonly success: boolean;
  readonly statusCode: number | null;
  readonly latencyMs: number;
  readonly errorMessage: string | null;
  readonly model: string | null;
}

function buildTestPayload(apiFormat: ApiFormat, targetModel: string | null): { url: string; body: string } {
  if (apiFormat === "anthropic") {
    return {
      url: "/v1/messages",
      body: JSON.stringify({
        model: targetModel || "claude-sonnet-4-20250514",
        messages: [{ role: "user", content: "hi" }],
        max_tokens: 10,
      }),
    };
  }

  return {
    url: "/v1/chat/completions",
    body: JSON.stringify({
      model: targetModel || "gpt-4o-mini",
      messages: [{ role: "user", content: "hi" }],
      max_tokens: 10,
    }),
  };
}

function buildHeaders(authType: AuthType, apiKey: string, apiFormat: ApiFormat): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };

  if (authType === "api-key" && apiFormat === "anthropic") {
    headers["x-api-key"] = apiKey;
    headers["anthropic-version"] = "2023-06-01";
  } else {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  return headers;
}

export interface TestConnectionParams {
  readonly base_url: string;
  readonly api_key: string;
  readonly api_format: ApiFormat;
  readonly auth_type: AuthType;
  readonly target_model: string | null;
}

export async function testConnection(params: TestConnectionParams): Promise<TestResult> {
  const { url: path, body } = buildTestPayload(params.api_format, params.target_model);
  const baseUrl = params.base_url.replace(/\/+$/, "");
  const fullUrl = `${baseUrl}${path}`;
  const headers = buildHeaders(params.auth_type, params.api_key, params.api_format);

  const start = performance.now();
  try {
    const response = await fetch(fullUrl, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(30_000),
    });

    const latencyMs = Math.round(performance.now() - start);
    const model = params.target_model || (params.api_format === "anthropic" ? "claude-sonnet-4-20250514" : "gpt-4o-mini");

    if (response.ok) {
      return { success: true, statusCode: response.status, latencyMs, errorMessage: null, model };
    }

    let errorMessage = `HTTP ${response.status}`;
    try {
      const errorBody = await response.json();
      const msg = errorBody?.error?.message ?? errorBody?.message ?? JSON.stringify(errorBody);
      errorMessage = `${response.status}: ${msg}`;
    } catch {
      // ignore parse error
    }

    return { success: false, statusCode: response.status, latencyMs, errorMessage, model };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    return { success: false, statusCode: null, latencyMs, errorMessage, model: null };
  }
}

export async function testAccountConnection(account: Account): Promise<TestResult> {
  const { url: path, body } = buildTestPayload(account.api_format, account.target_model);
  const baseUrl = account.base_url.replace(/\/+$/, "");
  const fullUrl = `${baseUrl}${path}`;
  const headers = buildHeaders(account.auth_type, account.api_key, account.api_format);

  const start = performance.now();
  try {
    const response = await fetch(fullUrl, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(30_000),
    });

    const latencyMs = Math.round(performance.now() - start);
    const model = account.target_model || (account.api_format === "anthropic" ? "claude-sonnet-4-20250514" : "gpt-4o-mini");

    if (response.ok) {
      return { success: true, statusCode: response.status, latencyMs, errorMessage: null, model };
    }

    let errorMessage = `HTTP ${response.status}`;
    try {
      const errorBody = await response.json();
      const msg = errorBody?.error?.message ?? errorBody?.message ?? JSON.stringify(errorBody);
      errorMessage = `${response.status}: ${msg}`;
    } catch {
      // ignore parse error
    }

    return { success: false, statusCode: response.status, latencyMs, errorMessage, model };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    return { success: false, statusCode: null, latencyMs, errorMessage, model: null };
  }
}
