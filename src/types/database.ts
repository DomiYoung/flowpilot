export type ApiFormat = "openai" | "anthropic";
export type AuthType = "api-key" | "bearer";

export type BaseModelTier = "opus" | "sonnet" | "haiku";
export type PlanningModelMode = "reasoning" | "coding" | "lightweight";

export type BaseModelMap = Partial<Record<BaseModelTier, string>>;
export type PlanningModelMap = Partial<Record<PlanningModelMode, string>>;

export interface AccountModelConfig {
  base?: BaseModelMap;
  planning?: PlanningModelMap;
}

export interface Preference {
  key: string;
  value: string;
  updated_at?: string;
}

export interface Account {
  id: string;
  name: string;
  base_url: string;
  api_key: string;
  api_format: ApiFormat;
  auth_type: AuthType;
  target_model: string | null;
  mode_models: string | null;
  provider: string | null;
  is_active: number;
  sort_order: number;
  tags: string;
  failure_count: number;
  priority: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProxyRequest {
  id: string;
  account_id: string;
  model: string | null;
  input_tokens: number;
  output_tokens: number;
  latency_ms: number | null;
  status_code: number | null;
  error_message: string | null;
  synced: number;
  created_at?: string;
  backend: string | null;
  route_type: string | null;
  reason: string | null;
  tool_names: string | null;
  ttfb_ms: number;
  success: number;
  stream: number;
  cache_write_tokens: number;
  cache_read_tokens: number;
  cost_usd: number;
  request_id: string | null;
  actual_model: string | null;
  task_type: string;
  requested_at: string | null;
}

export interface Session {
  id: number;
  session_id: string;
  project: string;
  slug: string | null;
  model: string | null;
  total_input_tokens: number;
  total_output_tokens: number;
  total_cache_write_tokens: number;
  total_cache_read_tokens: number;
  total_cost_usd: number;
  message_count: number;
  start_ts: string | null;
  end_ts: string | null;
  version: string | null;
  imported_at: string;
}

export interface Prompt {
  id: string;
  title: string;
  content: string;
  tags: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ConfigBackup {
  id: number;
  config_type: string;
  content: string;
  sha256: string;
  created_at?: string;
}

export interface RequestDetail {
  request_id: number;
  request_body: string | null;
  response_body: string | null;
  request_headers: string | null;
  response_headers: string | null;
  task_type: string | null;
  backend_url: string | null;
  created_at: string | null;
}

export interface RequestAttempt {
  id: number;
  request_id: number;
  attempt_order: number;
  backend_name: string;
  backend_url: string;
  status_code: number | null;
  latency_ms: number | null;
  error_body: string | null;
  success: number;
  created_at: string | null;
}
