/**
 * FlowPilot Proxy Server
 * Bun HTTP server that reads accounts from SQLite and proxies API requests.
 *
 * Usage: bun run src-proxy/server.ts --db /path/to/flowpilot.db [--port 18765]
 *
 * Workflow:
 *   Claude Code/Cursor → POST localhost:18765/v1/messages
 *     → FlowPilot Proxy
 *       → Read active accounts from SQLite
 *       → Select first active account (or round-robin)
 *       → Forward to upstream API (with format conversion if needed)
 *       → Record log to SQLite proxy_requests
 *       → Return response (SSE streaming supported)
 */

import { Database } from "bun:sqlite";
import { randomUUID } from "crypto";
import { parseArgs } from "util";
import { callBackend } from "./backend-client";
import { parseSSEStream, createSSEResponse } from "./sse-handler";
import {
  convertOpenAIStreamChunkToAnthropic,
  createStreamConversionState,
  createAnthropicMessageStart,
} from "./format-converter";
import {
  selectAccount,
  isRetryableError,
  setCachedRoute,
  readStrategyFromDb,
} from "./router";
import type { OpenAIStreamChunk } from "./format-converter";
import type { AccountRow, ProxyRequestLog, SSEEvent } from "./types";

// ── CLI Args ──────────────────────────────────────────

const { values: args } = parseArgs({
  args: Bun.argv.slice(2),
  options: {
    db: { type: "string", default: "" },
    port: { type: "string", default: "18765" },
  },
  strict: false,
});

const DB_PATH = args.db || "";
const PORT = parseInt(args.port ?? "18765", 10);
const ANTHROPIC_VERSION = "2023-06-01";

if (!DB_PATH) {
  console.error("Usage: bun run server.ts --db /path/to/flowpilot.db [--port 18765]");
  process.exit(1);
}

// ── Database ──────────────────────────────────────────

const db = new Database(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");

function getActiveAccounts(): AccountRow[] {
  const stmt = db.prepare(
    "SELECT id, name, base_url, api_key, api_format, auth_type, target_model, mode_models, provider, is_active, sort_order, COALESCE(failure_count, 0) as failure_count FROM accounts WHERE is_active = 1 ORDER BY sort_order ASC"
  );
  return stmt.all() as AccountRow[];
}

function recordRequest(log: ProxyRequestLog): void {
  try {
    db.prepare(
      `INSERT INTO proxy_requests (
         id, account_id, model, input_tokens, output_tokens, latency_ms,
         status_code, error_message, synced, created_at,
         backend, route_type, stream, success, request_id, requested_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, datetime('now'), ?, ?, ?, ?, ?, ?)`
    ).run(
      log.id,
      log.account_id,
      log.model,
      log.input_tokens,
      log.output_tokens,
      log.latency_ms,
      log.status_code,
      log.error_message,
      log.backend,
      log.route_type,
      log.stream,
      log.success,
      log.request_id,
      log.requested_at,
    );
  } catch (err) {
    console.error("[db] Failed to record request:", err);
  }
}

function incrementFailureCount(accountId: string): void {
  try {
    db.prepare("UPDATE accounts SET failure_count = COALESCE(failure_count, 0) + 1 WHERE id = ?").run(accountId);
  } catch (err) {
    console.error("[db] Failed to increment failure_count:", err);
  }
}

function resetFailureCount(accountId: string): void {
  try {
    db.prepare("UPDATE accounts SET failure_count = 0 WHERE id = ?").run(accountId);
  } catch (err) {
    console.error("[db] Failed to reset failure_count:", err);
  }
}

function recordAttempt(
  requestId: string,
  attemptOrder: number,
  account: AccountRow,
  statusCode: number | null,
  latencyMs: number,
  errorBody: string | null,
  success: boolean,
): void {
  try {
    const baseUrl = account.base_url.replace(/\/+$/, "");
    const backendUrl = account.api_format === "openai"
      ? `${baseUrl}/v1/chat/completions`
      : `${baseUrl}/v1/messages`;

    db.prepare(
      `INSERT INTO request_attempts (request_id, attempt_order, backend_name, backend_url, status_code, latency_ms, error_body, success, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    ).run(
      requestId,
      attemptOrder,
      account.name,
      backendUrl,
      statusCode,
      latencyMs,
      errorBody,
      success ? 1 : 0,
    );
  } catch (err) {
    console.error("[db] Failed to record attempt:", err);
  }
}

// ── Request Handler ───────────────────────────────────

async function handleProxy(req: Request): Promise<Response> {
  const accounts = getActiveAccounts();
  if (accounts.length === 0) {
    return Response.json(
      { error: { type: "configuration_error", message: "No active accounts configured in FlowPilot" } },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { error: { type: "invalid_request_error", message: "Invalid JSON body" } },
      { status: 400 }
    );
  }

  const requestModel = String(body.model ?? "unknown");
  const isStream = body.stream === true;
  const strategy = readStrategyFromDb(db);
  const triedIds = new Set<string>();

  // Fallback loop: try accounts until one succeeds or all exhausted
  for (let attempt = 0; attempt < accounts.length; attempt++) {
    const account = selectAccount(accounts, strategy, requestModel, triedIds);
    if (!account) break;
    triedIds.add(account.id);

    const requestId = randomUUID();
    const startTime = performance.now();

    console.log(`[proxy] ${requestId.slice(0, 8)} → ${account.name} (${account.api_format}) model=${requestModel} stream=${isStream} attempt=${attempt + 1}`);

    try {
      const result = await callBackend({
        account,
        request: body,
        anthropicVersion: ANTHROPIC_VERSION,
      });

      const latencyMs = Math.round(performance.now() - startTime);

      if (!result.response.ok) {
        let errorMessage = `HTTP ${result.response.status}`;
        try {
          const errorBody = await result.response.text();
          errorMessage = errorBody.slice(0, 500);
        } catch {
          // ignore
        }

        recordRequest({
          id: requestId,
          account_id: account.id,
          model: requestModel,
          input_tokens: 0,
          output_tokens: 0,
          latency_ms: latencyMs,
          status_code: result.response.status,
          error_message: errorMessage,
          backend: account.name,
          route_type: strategy,
          stream: isStream ? 1 : 0,
          success: 0,
          request_id: requestId,
          requested_at: new Date().toISOString(),
        });

        recordAttempt(requestId, attempt + 1, account, result.response.status, latencyMs, errorMessage, false);
        incrementFailureCount(account.id);

        console.log(`[proxy] ${requestId.slice(0, 8)} ✗ ${result.response.status} (${latencyMs}ms)`);

        // Fallback on retryable errors
        if (isRetryableError(result.response.status) && attempt < accounts.length - 1) {
          console.log(`[proxy] ${requestId.slice(0, 8)} ↻ retryable error, trying next account...`);
          continue;
        }

        return Response.json(
          { error: { type: "api_error", message: errorMessage } },
          { status: result.response.status }
        );
      }

      // Success — cache the route and reset failure count
      setCachedRoute(requestModel, account.id);
      resetFailureCount(account.id);

      // ── Non-streaming response ─────────────────────
      if (!isStream) {
        const responseBody = await result.response.text();
        let inputTokens = 0;
        let outputTokens = 0;

        try {
          const parsed = JSON.parse(responseBody);
          if (parsed.usage) {
            inputTokens = parsed.usage.input_tokens ?? parsed.usage.prompt_tokens ?? 0;
            outputTokens = parsed.usage.output_tokens ?? parsed.usage.completion_tokens ?? 0;
          }
        } catch {
          // ignore parse error
        }

        recordRequest({
          id: requestId,
          account_id: account.id,
          model: requestModel,
          input_tokens: inputTokens,
          output_tokens: outputTokens,
          latency_ms: latencyMs,
          status_code: result.response.status,
          error_message: null,
          backend: account.name,
          route_type: strategy,
          stream: 0,
          success: 1,
          request_id: requestId,
          requested_at: new Date().toISOString(),
        });

        recordAttempt(requestId, attempt + 1, account, result.response.status, latencyMs, null, true);

        console.log(`[proxy] ${requestId.slice(0, 8)} ✓ ${result.response.status} (${latencyMs}ms) tokens=${inputTokens}/${outputTokens}`);

        return new Response(responseBody, {
          status: result.response.status,
          headers: {
            "Content-Type": result.response.headers.get("Content-Type") ?? "application/json",
          },
        });
      }

      // ── Streaming response ─────────────────────────
      if (result.isOpenAI) {
        return handleOpenAIStream(result.response, requestModel, requestId, account, startTime, strategy);
      }

      return handleAnthropicPassthrough(result.response, requestModel, requestId, account, startTime, strategy);
    } catch (err) {
      const latencyMs = Math.round(performance.now() - startTime);
      const errorMessage = err instanceof Error ? err.message : "Unknown error";

      recordRequest({
        id: requestId,
        account_id: account.id,
        model: requestModel,
        input_tokens: 0,
        output_tokens: 0,
        latency_ms: latencyMs,
        status_code: null,
        error_message: errorMessage,
        backend: account.name,
        route_type: strategy,
        stream: isStream ? 1 : 0,
        success: 0,
        request_id: requestId,
        requested_at: new Date().toISOString(),
      });

      recordAttempt(requestId, attempt + 1, account, null, latencyMs, errorMessage, false);
      incrementFailureCount(account.id);

      console.error(`[proxy] ${requestId.slice(0, 8)} ✗ Error: ${errorMessage}`);

      // Network errors are retryable
      if (attempt < accounts.length - 1) {
        console.log(`[proxy] ${requestId.slice(0, 8)} ↻ network error, trying next account...`);
        continue;
      }

      return Response.json(
        { error: { type: "internal_error", message: errorMessage } },
        { status: 502 }
      );
    }
  }

  return Response.json(
    { error: { type: "configuration_error", message: "All accounts exhausted" } },
    { status: 503 }
  );
}

// ── OpenAI → Anthropic Stream Conversion ──────────────

function handleOpenAIStream(
  response: Response,
  model: string,
  requestId: string,
  account: AccountRow,
  startTime: number,
  routeType: string,
): Response {
  let state = createStreamConversionState();

  async function* convertStream(): AsyncGenerator<SSEEvent> {
    // Emit Anthropic message_start
    const startEvent = createAnthropicMessageStart(model);
    yield { event: "message_start", data: startEvent.split("data: ")[1]?.split("\n\n")[0] ?? "{}" };

    for await (const sseEvent of parseSSEStream(response)) {
      if (sseEvent.data === "[DONE]") break;

      let chunk: OpenAIStreamChunk;
      try {
        chunk = JSON.parse(sseEvent.data);
      } catch {
        continue;
      }

      const result = convertOpenAIStreamChunkToAnthropic(chunk, state);
      state = result.state;

      for (const eventStr of result.events) {
        const lines = eventStr.trim().split("\n");
        let event: string | undefined;
        let data = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) event = line.slice(7);
          else if (line.startsWith("data: ")) data = line.slice(6);
        }
        if (data) yield { event, data };
      }
    }

    // Record after stream completes
    const latencyMs = Math.round(performance.now() - startTime);
    recordRequest({
      id: requestId,
      account_id: account.id,
      model,
      input_tokens: state.inputTokens,
      output_tokens: state.outputTokens,
      latency_ms: latencyMs,
      status_code: 200,
      error_message: null,
      backend: account.name,
      route_type: routeType,
      stream: 1,
      success: 1,
      request_id: requestId,
      requested_at: new Date().toISOString(),
    });

    console.log(`[proxy] ${requestId.slice(0, 8)} ✓ stream done (${latencyMs}ms) tokens=${state.inputTokens}/${state.outputTokens}`);
  }

  return createSSEResponse(convertStream());
}

// ── Anthropic Stream Passthrough ──────────────────────

function handleAnthropicPassthrough(
  response: Response,
  model: string,
  requestId: string,
  account: AccountRow,
  startTime: number,
  routeType: string,
): Response {
  let inputTokens = 0;
  let outputTokens = 0;

  async function* passthroughStream(): AsyncGenerator<SSEEvent> {
    for await (const sseEvent of parseSSEStream(response)) {
      // Extract token usage from message_start and message_delta
      try {
        const parsed = JSON.parse(sseEvent.data);
        if (parsed.type === "message_start" && parsed.message?.usage) {
          inputTokens = parsed.message.usage.input_tokens ?? 0;
        }
        if (parsed.type === "message_delta" && parsed.usage) {
          outputTokens = parsed.usage.output_tokens ?? 0;
        }
      } catch {
        // ignore parse error
      }

      yield sseEvent;
    }

    const latencyMs = Math.round(performance.now() - startTime);
    recordRequest({
      id: requestId,
      account_id: account.id,
      model,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      latency_ms: latencyMs,
      status_code: 200,
      error_message: null,
      backend: account.name,
      route_type: routeType,
      stream: 1,
      success: 1,
      request_id: requestId,
      requested_at: new Date().toISOString(),
    });

    console.log(`[proxy] ${requestId.slice(0, 8)} ✓ stream done (${latencyMs}ms) tokens=${inputTokens}/${outputTokens}`);
  }

  return createSSEResponse(passthroughStream());
}

// ── Proxy API Key Auth ───────────────────────────────

function getOrCreateProxyApiKey(): string {
  const row = db.prepare("SELECT value FROM preferences WHERE key = 'proxy_api_key'").get() as { value: string } | null;
  if (row?.value) return row.value;

  const newKey = `fp-${randomUUID()}`;
  db.prepare(
    "INSERT INTO preferences (key, value, updated_at) VALUES ('proxy_api_key', ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')"
  ).run(newKey);
  console.log(`[flowpilot-proxy] Generated new proxy API key: ${newKey.slice(0, 6)}****`);
  return newKey;
}

const PROXY_API_KEY = getOrCreateProxyApiKey();

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key, anthropic-version",
  "Access-Control-Max-Age": "86400",
};

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    headers.set(key, value);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function extractApiKey(req: Request): string | null {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7);
  return req.headers.get("x-api-key");
}

function isAuthorized(req: Request): boolean {
  const key = extractApiKey(req);
  return key === PROXY_API_KEY;
}

// ── HTTP Server ───────────────────────────────────────

const server = Bun.serve({
  port: PORT,
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);

    if (req.method === "OPTIONS") {
      return withCors(new Response(null, { status: 204 }));
    }

    // Health check
    if (url.pathname === "/health" || url.pathname === "/") {
      const accounts = getActiveAccounts();
      const strategy = readStrategyFromDb(db);
      return withCors(Response.json({
        status: "ok",
        port: PORT,
        accounts: accounts.length,
        strategy,
        db: DB_PATH,
      }));
    }

    // Proxy endpoint — accept Anthropic-style /v1/messages
    if (req.method === "POST" && url.pathname === "/v1/messages") {
      if (!isAuthorized(req)) {
        return withCors(Response.json(
          { error: { type: "authentication_error", message: "Invalid or missing API key" } },
          { status: 401 }
        ));
      }
      return withCors(await handleProxy(req));
    }

    return withCors(Response.json(
      { error: { type: "not_found", message: `Unknown endpoint: ${req.method} ${url.pathname}` } },
      { status: 404 }
    ));
  },
});

console.log(`[flowpilot-proxy] Listening on http://localhost:${server.port}`);
console.log(`[flowpilot-proxy] Database: ${DB_PATH}`);
console.log(`[flowpilot-proxy] Active accounts: ${getActiveAccounts().length}`);

// ── Health Probe (Phase 5.2) ─────────────────────────
// Every 10 minutes, probe unhealthy accounts (failure_count >= 3).
// If probe succeeds, reset failure_count so the account re-enters rotation.

const HEALTH_PROBE_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const UNHEALTHY_THRESHOLD = 3;

function getUnhealthyAccounts(): AccountRow[] {
  const stmt = db.prepare(
    "SELECT id, name, base_url, api_key, api_format, auth_type, target_model, mode_models, provider, is_active, sort_order, COALESCE(failure_count, 0) as failure_count FROM accounts WHERE is_active = 1 AND COALESCE(failure_count, 0) >= ?",
  );
  return stmt.all(UNHEALTHY_THRESHOLD) as AccountRow[];
}

async function probeAccount(account: AccountRow): Promise<boolean> {
  try {
    const baseUrl = account.base_url.replace(/\/+$/, "");
    const url = account.api_format === "openai"
      ? `${baseUrl}/v1/chat/completions`
      : `${baseUrl}/v1/messages`;

    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (account.auth_type === "api-key" && account.api_format === "anthropic") {
      headers["x-api-key"] = account.api_key;
      headers["anthropic-version"] = ANTHROPIC_VERSION;
    } else {
      headers["Authorization"] = `Bearer ${account.api_key}`;
    }

    const body = account.api_format === "anthropic"
      ? { model: account.target_model || "claude-sonnet-4-20250514", messages: [{ role: "user", content: "hi" }], max_tokens: 1 }
      : { model: account.target_model || "gpt-4o-mini", messages: [{ role: "user", content: "hi" }], max_tokens: 1 };

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });

    return res.ok;
  } catch {
    return false;
  }
}

async function runHealthProbe(): Promise<void> {
  const unhealthy = getUnhealthyAccounts();
  if (unhealthy.length === 0) return;

  console.log(`[health-probe] Probing ${unhealthy.length} unhealthy account(s)...`);

  for (const account of unhealthy) {
    const ok = await probeAccount(account);
    if (ok) {
      resetFailureCount(account.id);
      console.log(`[health-probe] ${account.name} recovered, failure_count reset`);
    } else {
      console.log(`[health-probe] ${account.name} still unhealthy`);
    }
  }
}

setInterval(runHealthProbe, HEALTH_PROBE_INTERVAL_MS);
console.log(`[flowpilot-proxy] Health probe interval: ${HEALTH_PROBE_INTERVAL_MS / 60_000}min`);
