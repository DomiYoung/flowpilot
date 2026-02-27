import {
  Loader2,
  MessageSquare,
  ScanSearch,
  Coins,
  Database,
  Cpu,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useConversationStats } from "@/hooks/useConversationStats";
import type { AppConversationStats } from "@/lib/scan-conversations";

function formatTokens(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function formatCost(usd: number): string {
  if (usd >= 1000) return `$${(usd / 1000).toFixed(1)}K`;
  if (usd >= 1) return `$${usd.toFixed(2)}`;
  if (usd > 0) return `$${usd.toFixed(4)}`;
  return "$0";
}

function formatDate(iso: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

const APP_LABELS: Record<string, string> = {
  claude: "Claude Code",
  codex: "Codex CLI",
  gemini: "Gemini CLI",
};

const APP_COLORS: Record<string, string> = {
  claude: "bg-orange-600 hover:bg-orange-600",
  codex: "bg-green-600 hover:bg-green-600",
  gemini: "bg-blue-600 hover:bg-blue-600",
};

function AppStatsCard({ stats }: { stats: AppConversationStats }): React.ReactElement {
  const modelEntries = Object.entries(stats.models)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);
  const maxCount = modelEntries[0]?.[1] ?? 1;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">{APP_LABELS[stats.app]}</CardTitle>
          <Badge className={APP_COLORS[stats.app]}>{stats.sessionCount} sessions</Badge>
        </div>
        {stats.dateRange.earliest && (
          <CardDescription className="text-xs">
            {formatDate(stats.dateRange.earliest)} — {formatDate(stats.dateRange.latest)}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {stats.totalInputTokens > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-muted-foreground">Input Tokens</p>
                <p className="text-lg font-semibold">{formatTokens(stats.totalInputTokens)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Output Tokens</p>
                <p className="text-lg font-semibold">{formatTokens(stats.totalOutputTokens)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Cache Read</p>
                <p className="text-lg font-semibold">{formatTokens(stats.cacheReadTokens)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">估算成本</p>
                <p className="text-lg font-semibold">{formatCost(stats.estimatedCostUsd)}</p>
              </div>
              {stats.reasoningTokens > 0 && (
                <div>
                  <p className="text-muted-foreground">Reasoning</p>
                  <p className="text-lg font-semibold">{formatTokens(stats.reasoningTokens)}</p>
                </div>
              )}
            </div>

            {modelEntries.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">模型分布</p>
                {modelEntries.map(([model, count]) => (
                  <div key={model} className="flex items-center gap-2 text-xs">
                    <span className="w-36 truncate font-mono" title={model}>{model}</span>
                    <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary/60"
                        style={{ width: `${(count / maxCount) * 100}%` }}
                      />
                    </div>
                    <span className="w-10 text-right text-muted-foreground">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            {stats.sessionCount > 0
              ? "Protobuf 格式，仅统计会话数"
              : "未找到对话数据"}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function ConversationsPage(): React.ReactElement {
  const { apps, totals, isLoading, isScanned, error, scan } = useConversationStats();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          数据分析 / 对话统计
        </p>
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-semibold">对话统计</h2>
          {isScanned && totals && (
            <Badge variant="secondary">{totals.sessions} 个会话</Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          扫描 Claude Code、Codex CLI、Gemini CLI 的本地对话文件，汇总 Token 消耗与成本。
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-end">
        <Button size="sm" onClick={() => scan()} disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <ScanSearch className="mr-2 h-4 w-4" />
          )}
          {isScanned ? "重新扫描" : "扫描对话"}
        </Button>
      </div>

      {/* Not scanned yet */}
      {!isScanned && !isLoading && (
        <div className="rounded-md border border-dashed border-border p-12 text-center">
          <ScanSearch className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <p className="mt-3 text-sm font-medium">点击「扫描对话」开始</p>
          <p className="mt-1 text-xs text-muted-foreground">
            将扫描 ~/.claude/projects/、~/.codex/sessions/、~/.gemini/antigravity/ 目录
          </p>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-sm text-muted-foreground">扫描对话文件...</span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          扫描失败: {String(error)}
        </div>
      )}

      {/* KPI Cards */}
      {isScanned && !isLoading && totals && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="flex items-center gap-3 py-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
                  <MessageSquare className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">总会话数</p>
                  <p className="text-2xl font-bold">{totals.sessions}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 py-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
                  <Cpu className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">总 Token 消耗</p>
                  <p className="text-2xl font-bold">
                    {formatTokens(totals.inputTokens + totals.outputTokens)}
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 py-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
                  <Database className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">缓存命中率</p>
                  <p className="text-2xl font-bold">
                    {(totals.cacheHitRate * 100).toFixed(1)}%
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 py-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
                  <Coins className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">总成本估算</p>
                  <p className="text-2xl font-bold">{formatCost(totals.estimatedCostUsd)}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Per-App Cards */}
          <div className="grid gap-4 lg:grid-cols-3">
            {apps.map((appStats) => (
              <AppStatsCard key={appStats.app} stats={appStats} />
            ))}
          </div>
        </>
      )}

      {isScanned && !isLoading && !totals && !error && (
        <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          未找到任何对话数据。
        </div>
      )}
    </div>
  );
}
