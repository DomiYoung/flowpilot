import { readDir, readTextFile, exists } from "@tauri-apps/plugin-fs";
import { homeDir } from "@tauri-apps/api/path";

export interface AppConversationStats {
  app: "claude" | "codex" | "gemini";
  sessionCount: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  reasoningTokens: number;
  estimatedCostUsd: number;
  models: Record<string, number>;
  dateRange: { earliest: string; latest: string };
}

export interface ConversationScanResult {
  apps: AppConversationStats[];
  totals: {
    sessions: number;
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
    cacheWriteTokens: number;
    reasoningTokens: number;
    estimatedCostUsd: number;
    cacheHitRate: number;
  };
  scannedAt: string;
}

// Simplified pricing per 1M tokens (input / output)
const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  "claude-opus": { input: 15, output: 75 },
  "claude-sonnet": { input: 3, output: 15 },
  "claude-haiku": { input: 0.25, output: 1.25 },
  "codex-default": { input: 2, output: 8 },
};

function matchPricing(model: string): { input: number; output: number } {
  const m = model.toLowerCase();
  if (m.includes("opus")) return MODEL_PRICING["claude-opus"]!;
  if (m.includes("haiku")) return MODEL_PRICING["claude-haiku"]!;
  if (m.includes("sonnet") || m.includes("claude")) return MODEL_PRICING["claude-sonnet"]!;
  return MODEL_PRICING["codex-default"]!;
}

function estimateCost(
  inputTokens: number,
  outputTokens: number,
  cacheReadTokens: number,
  model: string,
): number {
  const pricing = matchPricing(model);
  const inputCost = ((inputTokens - cacheReadTokens) / 1_000_000) * pricing.input;
  const cacheCost = (cacheReadTokens / 1_000_000) * pricing.input * 0.1;
  const outputCost = (outputTokens / 1_000_000) * pricing.output;
  return inputCost + cacheCost + outputCost;
}

async function collectJsonlFiles(basePath: string): Promise<string[]> {
  const files: string[] = [];
  try {
    const dirExists = await exists(basePath);
    if (!dirExists) return files;
    const entries = await readDir(basePath);
    for (const entry of entries) {
      const fullPath = `${basePath}/${entry.name}`;
      if (entry.isDirectory) {
        const subFiles = await collectJsonlFiles(fullPath);
        files.push(...subFiles);
      } else if (entry.name.endsWith(".jsonl")) {
        files.push(fullPath);
      }
    }
  } catch {
    // directory not readable, skip
  }
  return files;
}

async function scanClaude(home: string): Promise<AppConversationStats> {
  const stats: AppConversationStats = {
    app: "claude",
    sessionCount: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    estimatedCostUsd: 0,
    models: {},
    dateRange: { earliest: "", latest: "" },
  };

  const basePath = `${home}.claude/projects`;
  const files = await collectJsonlFiles(basePath);
  stats.sessionCount = files.length;

  let primaryModel = "claude-sonnet";

  for (const filePath of files) {
    try {
      const content = await readTextFile(filePath);
      const lines = content.split("\n");
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const entry = JSON.parse(line);
          if (entry.type !== "assistant" || !entry.message?.usage) continue;

          const usage = entry.message.usage;
          stats.totalInputTokens += usage.input_tokens ?? 0;
          stats.totalOutputTokens += usage.output_tokens ?? 0;
          stats.cacheReadTokens += usage.cache_read_input_tokens ?? 0;
          stats.cacheWriteTokens += usage.cache_creation_input_tokens ?? 0;

          const model = entry.message.model ?? "unknown";
          if (model !== "unknown") primaryModel = model;
          stats.models[model] = (stats.models[model] ?? 0) + 1;

          const ts = entry.timestamp ?? entry.message?.created_at;
          if (ts) {
            const dateStr = typeof ts === "number"
              ? new Date(ts * 1000).toISOString()
              : String(ts);
            if (!stats.dateRange.earliest || dateStr < stats.dateRange.earliest) {
              stats.dateRange.earliest = dateStr;
            }
            if (!stats.dateRange.latest || dateStr > stats.dateRange.latest) {
              stats.dateRange.latest = dateStr;
            }
          }
        } catch {
          // malformed line, skip
        }
      }
    } catch {
      // file not readable, skip
    }
  }

  stats.estimatedCostUsd = estimateCost(
    stats.totalInputTokens,
    stats.totalOutputTokens,
    stats.cacheReadTokens,
    primaryModel,
  );

  return stats;
}

async function scanCodex(home: string): Promise<AppConversationStats> {
  const stats: AppConversationStats = {
    app: "codex",
    sessionCount: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    estimatedCostUsd: 0,
    models: {},
    dateRange: { earliest: "", latest: "" },
  };

  const basePath = `${home}.codex/sessions`;
  const files = await collectJsonlFiles(basePath);
  stats.sessionCount = files.length;

  for (const filePath of files) {
    try {
      const content = await readTextFile(filePath);
      const lines = content.split("\n");

      // Find the last token_count event (cumulative total)
      let lastTokenUsage: Record<string, number> | null = null;
      let lastModel = "";
      let fileEarliest = "";
      let fileLatest = "";

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const entry = JSON.parse(line);

          // Track timestamps
          const ts = entry.timestamp ?? entry.created_at;
          if (ts) {
            const dateStr = typeof ts === "number"
              ? new Date(ts * 1000).toISOString()
              : String(ts);
            if (!fileEarliest || dateStr < fileEarliest) fileEarliest = dateStr;
            if (!fileLatest || dateStr > fileLatest) fileLatest = dateStr;
          }

          // Track model
          if (entry.model) lastModel = entry.model;
          if (entry.session_meta?.model_provider) {
            lastModel = entry.session_meta.model_provider;
          }

          // token_count event has cumulative totals
          if (entry.type === "token_count" && entry.total_token_usage) {
            lastTokenUsage = entry.total_token_usage;
          }
        } catch {
          // malformed line, skip
        }
      }

      if (lastTokenUsage) {
        stats.totalInputTokens += lastTokenUsage.input_tokens ?? 0;
        stats.totalOutputTokens += lastTokenUsage.output_tokens ?? 0;
        stats.cacheReadTokens += lastTokenUsage.cached_input_tokens ?? 0;
        stats.reasoningTokens += lastTokenUsage.reasoning_output_tokens ?? 0;
      }

      if (lastModel) {
        stats.models[lastModel] = (stats.models[lastModel] ?? 0) + 1;
      }

      if (fileEarliest) {
        if (!stats.dateRange.earliest || fileEarliest < stats.dateRange.earliest) {
          stats.dateRange.earliest = fileEarliest;
        }
      }
      if (fileLatest) {
        if (!stats.dateRange.latest || fileLatest > stats.dateRange.latest) {
          stats.dateRange.latest = fileLatest;
        }
      }
    } catch {
      // file not readable, skip
    }
  }

  const primaryModel = Object.keys(stats.models)[0] ?? "codex-default";
  stats.estimatedCostUsd = estimateCost(
    stats.totalInputTokens,
    stats.totalOutputTokens,
    stats.cacheReadTokens,
    primaryModel,
  );

  return stats;
}

async function scanGemini(home: string): Promise<AppConversationStats> {
  const stats: AppConversationStats = {
    app: "gemini",
    sessionCount: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    estimatedCostUsd: 0,
    models: {},
    dateRange: { earliest: "", latest: "" },
  };

  const basePath = `${home}.gemini/antigravity/conversations`;
  try {
    const dirExists = await exists(basePath);
    if (!dirExists) return stats;
    const entries = await readDir(basePath);
    stats.sessionCount = entries.filter(
      (e) => !e.isDirectory && e.name.endsWith(".pb"),
    ).length;
  } catch {
    // directory not readable
  }

  return stats;
}

export async function scanAllConversations(): Promise<ConversationScanResult> {
  const home = await homeDir();

  const [claude, codex, gemini] = await Promise.all([
    scanClaude(home),
    scanCodex(home),
    scanGemini(home),
  ]);

  const apps = [claude, codex, gemini];

  const totalInput = apps.reduce((s, a) => s + a.totalInputTokens, 0);
  const totalOutput = apps.reduce((s, a) => s + a.totalOutputTokens, 0);
  const totalCacheRead = apps.reduce((s, a) => s + a.cacheReadTokens, 0);
  const totalCacheWrite = apps.reduce((s, a) => s + a.cacheWriteTokens, 0);

  const cacheHitRate = totalInput > 0
    ? totalCacheRead / totalInput
    : 0;

  return {
    apps,
    totals: {
      sessions: apps.reduce((s, a) => s + a.sessionCount, 0),
      inputTokens: totalInput,
      outputTokens: totalOutput,
      cacheReadTokens: totalCacheRead,
      cacheWriteTokens: totalCacheWrite,
      reasoningTokens: apps.reduce((s, a) => s + a.reasoningTokens, 0),
      estimatedCostUsd: apps.reduce((s, a) => s + a.estimatedCostUsd, 0),
      cacheHitRate,
    },
    scannedAt: new Date().toISOString(),
  };
}
