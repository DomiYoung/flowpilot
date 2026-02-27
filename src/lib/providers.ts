import type { ApiFormat, AuthType } from "@/types/database";

export interface ProviderPreset {
  readonly id: string;
  readonly name: string;
  readonly baseUrl: string;
  readonly apiFormat: ApiFormat;
  readonly authType: AuthType;
  readonly defaultModel?: string;
}

export const PROVIDERS: readonly ProviderPreset[] = [
  {
    id: "anthropic",
    name: "Anthropic (Claude)",
    baseUrl: "https://api.anthropic.com",
    apiFormat: "anthropic",
    authType: "api-key",
    defaultModel: "claude-sonnet-4-20250514",
  },
  {
    id: "openai",
    name: "OpenAI (GPT/Codex)",
    baseUrl: "https://api.openai.com",
    apiFormat: "openai",
    authType: "bearer",
    defaultModel: "gpt-4o-mini",
  },
  {
    id: "gemini",
    name: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com",
    apiFormat: "openai",
    authType: "bearer",
    defaultModel: "gemini-2.0-flash",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    baseUrl: "https://api.deepseek.com",
    apiFormat: "openai",
    authType: "bearer",
    defaultModel: "deepseek-chat",
  },
  {
    id: "qwen",
    name: "通义千问",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode",
    apiFormat: "openai",
    authType: "bearer",
    defaultModel: "qwen-turbo",
  },
  {
    id: "zhipu",
    name: "智谱 GLM",
    baseUrl: "https://open.bigmodel.cn/api/paas",
    apiFormat: "openai",
    authType: "bearer",
    defaultModel: "glm-4-flash",
  },
  {
    id: "custom",
    name: "自定义",
    baseUrl: "",
    apiFormat: "openai",
    authType: "bearer",
  },
] as const;

export function getProvider(id: string): ProviderPreset | undefined {
  return PROVIDERS.find((p) => p.id === id);
}

export function getProviderName(id: string | null | undefined): string {
  if (!id) return "自定义";
  return getProvider(id)?.name ?? id;
}
