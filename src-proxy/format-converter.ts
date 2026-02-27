/**
 * Format Converter: Anthropic ↔ OpenAI API format conversion
 * Adapted for FlowPilot standalone proxy.
 */

import { randomUUID } from "crypto";

// ── Types ──────────────────────────────────────────────

export interface AnthropicContentBlock {
  type: "text" | "image" | "tool_use" | "tool_result" | "thinking";
  text?: string;
  id?: string;
  name?: string;
  input?: Record<string, unknown>;
  tool_use_id?: string;
  content?: string | AnthropicContentBlock[];
  source?: { type: string; media_type: string; data: string };
  is_error?: boolean;
  cache_control?: { type: string };
}

export interface AnthropicMessage {
  role: "user" | "assistant";
  content: string | AnthropicContentBlock[];
}

export interface AnthropicRequest {
  model: string;
  messages: AnthropicMessage[];
  max_tokens: number;
  system?: string | AnthropicContentBlock[];
  temperature?: number;
  stream?: boolean;
  stop_sequences?: string[];
  tools?: AnthropicTool[];
  thinking?: { type: string; budget_tokens?: number };
  [key: string]: unknown;
}

export interface AnthropicTool {
  name: string;
  description?: string;
  input_schema: Record<string, unknown>;
  cache_control?: { type: string };
}

export interface OpenAIMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: OpenAIToolCall[];
  tool_call_id?: string;
}

export interface OpenAIToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

export interface OpenAIRequest {
  model: string;
  messages: OpenAIMessage[];
  max_completion_tokens?: number;
  temperature?: number;
  stream?: boolean;
  stop?: string[];
  tools?: OpenAITool[];
  [key: string]: unknown;
}

export interface OpenAITool {
  type: "function";
  function: { name: string; description?: string; parameters: Record<string, unknown> };
}

// ── Constants ──────────────────────────────────────────

const TOOL_RESULT_MAX_CHARS = 80_000;
const TRUNCATION_GUIDANCE = "\n\n[Content truncated due to length.]";
const SCHEMA_STRIP_FIELDS = new Set(["deprecated", "x-google-identifier", "x-google-enum-descriptions"]);

// ── Helpers ────────────────────────────────────────────

function truncateToolResult(content: string): string {
  if (content.length <= TOOL_RESULT_MAX_CHARS) return content;
  return content.slice(0, TOOL_RESULT_MAX_CHARS) + TRUNCATION_GUIDANCE;
}

function sanitizeJsonSchema(schema: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    if (SCHEMA_STRIP_FIELDS.has(key)) continue;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      result[key] = sanitizeJsonSchema(value as Record<string, unknown>);
    } else if (Array.isArray(value)) {
      result[key] = value.map((item) =>
        item && typeof item === "object" ? sanitizeJsonSchema(item as Record<string, unknown>) : item
      );
    } else {
      result[key] = value;
    }
  }
  return result;
}

function repairJSON(str: string): string {
  try {
    JSON.parse(str);
    return str;
  } catch {
    let repaired = str.trim();
    const quoteCount = (repaired.match(/(?<!\\)"/g) || []).length;
    if (quoteCount % 2 !== 0) repaired += '"';
    const opens = (repaired.match(/[{[]/g) || []).length;
    const closes = (repaired.match(/[}\]]/g) || []).length;
    for (let i = 0; i < opens - closes; i++) {
      const lastOpen = Math.max(repaired.lastIndexOf("{"), repaired.lastIndexOf("["));
      repaired += repaired[lastOpen] === "{" ? "}" : "]";
    }
    try {
      JSON.parse(repaired);
      return repaired;
    } catch {
      return str;
    }
  }
}

// ── Anthropic → OpenAI ─────────────────────────────────

function convertAnthropicMessageToOpenAI(
  msg: AnthropicMessage,
  seenToolIds: Set<string>
): OpenAIMessage[] {
  const result: OpenAIMessage[] = [];

  if (typeof msg.content === "string") {
    result.push({ role: msg.role, content: msg.content || " " });
    return result;
  }

  const textParts: string[] = [];
  const toolCalls: OpenAIToolCall[] = [];
  const toolResults: Array<{ id: string; content: string }> = [];

  for (const block of msg.content) {
    switch (block.type) {
      case "text":
        if (block.text) textParts.push(block.text);
        break;
      case "thinking":
        break; // Strip for OpenAI
      case "tool_use":
        if (block.id && block.name) {
          if (seenToolIds.has(block.id)) break;
          seenToolIds.add(block.id);
          toolCalls.push({
            id: block.id,
            type: "function",
            function: { name: block.name, arguments: JSON.stringify(block.input ?? {}) },
          });
        }
        break;
      case "tool_result":
        if (block.tool_use_id) {
          let content = typeof block.content === "string"
            ? block.content
            : Array.isArray(block.content)
              ? block.content.filter((b) => b.type === "text").map((b) => b.text).join("\n")
              : JSON.stringify(block.content ?? "");
          content = truncateToolResult(content);
          if (block.is_error) content = `[ERROR] ${content}`;
          toolResults.push({ id: block.tool_use_id, content });
        }
        break;
      case "image":
        textParts.push("[Image content]");
        break;
    }
  }

  if (msg.role === "assistant") {
    const assistantMsg: OpenAIMessage = {
      role: "assistant",
      content: textParts.length > 0 ? textParts.join("\n") : null,
    };
    if (toolCalls.length > 0) assistantMsg.tool_calls = toolCalls;
    if (!assistantMsg.content && !assistantMsg.tool_calls?.length) assistantMsg.content = " ";
    result.push(assistantMsg);
  } else if (msg.role === "user") {
    for (const tr of toolResults) {
      result.push({ role: "tool", tool_call_id: tr.id, content: tr.content });
    }
    if (textParts.length > 0) result.push({ role: "user", content: textParts.join("\n") });
    if (toolResults.length === 0 && textParts.length === 0) result.push({ role: "user", content: " " });
  }

  return result;
}

export function convertAnthropicToOpenAI(request: AnthropicRequest): OpenAIRequest {
  const messages: OpenAIMessage[] = [];

  if (request.system) {
    const systemContent = typeof request.system === "string"
      ? request.system
      : request.system.filter((b) => b.type === "text").map((b) => b.text).join("\n\n");
    if (systemContent) messages.push({ role: "system", content: systemContent });
  }

  const seenToolIds = new Set<string>();
  for (const msg of request.messages) {
    messages.push(...convertAnthropicMessageToOpenAI(msg, seenToolIds));
  }

  const openaiRequest: OpenAIRequest = {
    model: request.model,
    messages,
    max_completion_tokens: Math.min(request.max_tokens, 16384),
    stream: request.stream,
  };

  if (request.temperature !== undefined) openaiRequest.temperature = request.temperature;
  if (request.stop_sequences) openaiRequest.stop = request.stop_sequences;

  if (request.tools && request.tools.length > 0) {
    openaiRequest.tools = request.tools.map((tool) => ({
      type: "function" as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: sanitizeJsonSchema(tool.input_schema),
      },
    }));
  }

  return openaiRequest;
}

// ── SSE Stream Conversion (OpenAI → Anthropic) ────────

export interface OpenAIStreamChunk {
  id: string;
  choices: Array<{
    index: number;
    delta: {
      role?: string;
      content?: string;
      tool_calls?: Array<{
        index: number;
        id?: string;
        type?: string;
        function?: { name?: string; arguments?: string };
      }>;
    };
    finish_reason: string | null;
  }>;
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

export interface StreamConversionState {
  contentBlockStarted: boolean;
  toolCallIds: Map<number, string>;
  seenToolIds: Set<string>;
  openBlockIndices: Set<number>;
  toolArgsAccumulated: Map<number, string>;
  inputTokens: number;
  outputTokens: number;
  accumulatedContent: string;
}

export function createStreamConversionState(): StreamConversionState {
  return {
    contentBlockStarted: false,
    toolCallIds: new Map(),
    seenToolIds: new Set(),
    openBlockIndices: new Set(),
    toolArgsAccumulated: new Map(),
    inputTokens: 0,
    outputTokens: 0,
    accumulatedContent: "",
  };
}

export function convertOpenAIStreamChunkToAnthropic(
  chunk: OpenAIStreamChunk,
  state: StreamConversionState
): { events: string[]; state: StreamConversionState } {
  const events: string[] = [];

  if (chunk.usage) {
    state.inputTokens = chunk.usage.prompt_tokens ?? 0;
    state.outputTokens = chunk.usage.completion_tokens ?? 0;
  }

  const choice = chunk.choices?.[0];
  if (!choice) {
    if (state.outputTokens === 0 && state.accumulatedContent.length > 0) {
      state.outputTokens = Math.ceil(state.accumulatedContent.length / 4);
    }
    return { events, state };
  }

  const delta = choice.delta;

  if (delta.content) {
    state.accumulatedContent += delta.content;
    if (!state.contentBlockStarted) {
      events.push(
        `event: content_block_start\ndata: ${JSON.stringify({
          type: "content_block_start", index: 0,
          content_block: { type: "text", text: "" },
        })}\n\n`
      );
      state.contentBlockStarted = true;
    }
    events.push(
      `event: content_block_delta\ndata: ${JSON.stringify({
        type: "content_block_delta", index: 0,
        delta: { type: "text_delta", text: delta.content },
      })}\n\n`
    );
  }

  if (delta.tool_calls) {
    for (const tc of delta.tool_calls) {
      const toolIndex = tc.index + (state.contentBlockStarted ? 1 : 0);
      if (tc.id && tc.function?.name) {
        if (state.seenToolIds.has(tc.id)) continue;
        state.seenToolIds.add(tc.id);
        events.push(
          `event: content_block_start\ndata: ${JSON.stringify({
            type: "content_block_start", index: toolIndex,
            content_block: { type: "tool_use", id: tc.id, name: tc.function.name, input: {} },
          })}\n\n`
        );
        state.toolCallIds.set(tc.index, tc.id);
        state.openBlockIndices.add(toolIndex);
      }
      if (tc.function?.arguments) {
        state.toolArgsAccumulated.set(
          tc.index,
          (state.toolArgsAccumulated.get(tc.index) ?? "") + tc.function.arguments
        );
        events.push(
          `event: content_block_delta\ndata: ${JSON.stringify({
            type: "content_block_delta", index: toolIndex,
            delta: { type: "input_json_delta", partial_json: tc.function.arguments },
          })}\n\n`
        );
      }
    }
  }

  if (choice.finish_reason) {
    if (state.outputTokens === 0 && state.accumulatedContent.length > 0) {
      state.outputTokens = Math.ceil(state.accumulatedContent.length / 4);
    }
    if (state.contentBlockStarted) {
      events.push(`event: content_block_stop\ndata: ${JSON.stringify({ type: "content_block_stop", index: 0 })}\n\n`);
    }
    for (const blockIndex of state.openBlockIndices) {
      events.push(`event: content_block_stop\ndata: ${JSON.stringify({ type: "content_block_stop", index: blockIndex })}\n\n`);
    }

    let stopReason = "end_turn";
    if (choice.finish_reason === "length") stopReason = "max_tokens";
    else if (choice.finish_reason === "tool_calls") stopReason = "tool_use";

    events.push(
      `event: message_delta\ndata: ${JSON.stringify({
        type: "message_delta",
        delta: { stop_reason: stopReason, stop_sequence: null },
        usage: { input_tokens: state.inputTokens ?? 0, output_tokens: state.outputTokens ?? 0 },
      })}\n\n`
    );
    events.push(`event: message_stop\ndata: ${JSON.stringify({ type: "message_stop" })}\n\n`);
  }

  return { events, state };
}

export function createAnthropicMessageStart(model: string, inputTokens = 0): string {
  return `event: message_start\ndata: ${JSON.stringify({
    type: "message_start",
    message: {
      id: `msg_${randomUUID()}`, type: "message", role: "assistant", content: [], model,
      stop_reason: null, stop_sequence: null,
      usage: { input_tokens: inputTokens, output_tokens: 0 },
    },
  })}\n\n`;
}

export { repairJSON };
