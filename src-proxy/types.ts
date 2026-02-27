/** FlowPilot Proxy Types */

export type ApiFormat = "anthropic" | "openai";
export type AuthType = "api-key" | "bearer";

export interface AccountRow {
  readonly id: string;
  readonly name: string;
  readonly base_url: string;
  readonly api_key: string;
  readonly api_format: ApiFormat;
  readonly auth_type: AuthType;
  readonly target_model: string | null;
  readonly mode_models: string | null;
  readonly provider: string | null;
  readonly is_active: number;
  readonly sort_order: number;
  readonly failure_count: number;
}

export interface SSEEvent {
  readonly event?: string;
  readonly data: string;
}

export interface ProxyRequestLog {
  readonly id: string;
  readonly account_id: string;
  readonly model: string | null;
  readonly input_tokens: number;
  readonly output_tokens: number;
  readonly latency_ms: number;
  readonly status_code: number | null;
  readonly error_message: string | null;
  readonly backend: string | null;
  readonly route_type: string | null;
  readonly stream: number;
  readonly success: number;
  readonly request_id: string | null;
  readonly requested_at: string | null;
}
