/**
 * Backend Client: forwards requests to upstream APIs with format conversion.
 * Adapted for FlowPilot standalone proxy.
 */

import type { AccountRow } from "./types";
import { convertAnthropicToOpenAI } from "./format-converter";
import type { AnthropicRequest } from "./format-converter";

function pickModeModel(account: AccountRow, request: Record<string, unknown>): string | null {
  const taskType = String(request.task_type ?? request.taskType ?? "").trim().toLowerCase();
  if (!taskType) return null;

  if (!account.mode_models) return null;

  try {
    const parsed = JSON.parse(account.mode_models) as unknown;
    if (!parsed || typeof parsed !== "object") return null;

    const root = parsed as Record<string, unknown>;
    const planning =
      root.planning && typeof root.planning === "object"
        ? (root.planning as Record<string, unknown>)
        : null;
    const base =
      root.base && typeof root.base === "object"
        ? (root.base as Record<string, unknown>)
        : null;

    const fromPlanning = planning?.[taskType];
    if (typeof fromPlanning === "string" && fromPlanning.trim()) {
      return fromPlanning.trim();
    }

    const fromBase = base?.[taskType];
    if (typeof fromBase === "string" && fromBase.trim()) {
      return fromBase.trim();
    }

    // Backward compatibility: old records may still store mode map at root level.
    const fromRoot = root[taskType];
    if (typeof fromRoot === "string" && fromRoot.trim()) {
      return fromRoot.trim();
    }

    return null;
  } catch {
    return null;
  }
}

export interface CallBackendParams {
  readonly account: AccountRow;
  readonly request: Record<string, unknown>;
  readonly anthropicVersion: string;
}

export interface CallBackendResult {
  readonly response: Response;
  readonly isOpenAI: boolean;
  readonly actualUrl: string;
}

export async function callBackend({
  account,
  request,
  anthropicVersion,
}: CallBackendParams): Promise<CallBackendResult> {
  if (account.api_format === "openai") {
    return callOpenAIBackend(account, request);
  }
  return callAnthropicBackend(account, request, anthropicVersion);
}

async function callAnthropicBackend(
  account: AccountRow,
  request: Record<string, unknown>,
  anthropicVersion: string
): Promise<CallBackendResult> {
  const baseUrl = account.base_url.replace(/\/+$/, "");
  const url = `${baseUrl}/v1/messages`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(account.auth_type === "bearer"
      ? { "Authorization": `Bearer ${account.api_key}` }
      : { "x-api-key": account.api_key }),
    "anthropic-version": anthropicVersion,
  };

  const body = { ...request };
  const modeModel = pickModeModel(account, request);
  if (modeModel) {
    body.model = modeModel;
  } else if (account.target_model) {
    body.model = account.target_model;
  }

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  return { response, isOpenAI: false, actualUrl: url };
}

async function callOpenAIBackend(
  account: AccountRow,
  request: Record<string, unknown>
): Promise<CallBackendResult> {
  const openaiReq = convertAnthropicToOpenAI(request as unknown as AnthropicRequest);
  const modeModel = pickModeModel(account, request);
  if (modeModel) {
    openaiReq.model = modeModel;
  } else if (account.target_model) {
    openaiReq.model = account.target_model;
  }
  if (openaiReq.stream) {
    (openaiReq as Record<string, unknown>).stream_options = { include_usage: true };
  }

  const baseUrl = account.base_url.replace(/\/+$/, "");
  const url = `${baseUrl}/v1/chat/completions`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${account.api_key}`,
  };

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(openaiReq),
  });

  return { response, isOpenAI: true, actualUrl: url };
}
