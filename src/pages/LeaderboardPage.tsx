import { useState } from "react";
import { ArrowDown, ArrowUp, Minus, Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useLeaderboard } from "@/hooks/useLeaderboard";
import { TeamApiStatus } from "@/components/team/TeamApiStatus";
import type { LeaderboardRange } from "@/types/team";

const RANGES: { label: string; value: LeaderboardRange }[] = [
  { label: "本周", value: "week" },
  { label: "本月", value: "month" },
  { label: "全部", value: "all" },
];

const PODIUM_COLORS = [
  "from-yellow-400/20 to-yellow-500/5 border-yellow-400/40",
  "from-slate-300/20 to-slate-400/5 border-slate-400/40",
  "from-amber-600/20 to-amber-700/5 border-amber-600/40",
];

const PODIUM_LABELS = ["🥇", "🥈", "🥉"];

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function RankChange({ change }: { change: number }): React.ReactElement {
  if (change > 0) return <span className="flex items-center gap-0.5 text-xs text-green-600"><ArrowUp className="h-3 w-3" />{change}</span>;
  if (change < 0) return <span className="flex items-center gap-0.5 text-xs text-red-500"><ArrowDown className="h-3 w-3" />{Math.abs(change)}</span>;
  return <span className="flex items-center gap-0.5 text-xs text-muted-foreground"><Minus className="h-3 w-3" /></span>;
}

export default function LeaderboardPage(): React.ReactElement {
  const [range, setRange] = useState<LeaderboardRange>("week");
  const { entries, isLoading } = useLeaderboard(range);

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">团队效能</p>
          <h2 className="text-2xl font-semibold">排行榜</h2>
          <p className="text-sm text-muted-foreground">团队成员 AI 使用效能排名</p>
        </div>
        <div className="flex items-center gap-2">
          <TeamApiStatus />
          {RANGES.map((r) => (
            <Button key={r.value} variant={range === r.value ? "default" : "ghost"} size="sm" onClick={() => setRange(r.value)}>
              {r.label}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">加载中...</div>
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="grid gap-4 sm:grid-cols-3">
            {top3.map((entry, i) => (
              <Card key={entry.member.id} className={cn("relative overflow-hidden border bg-gradient-to-b", PODIUM_COLORS[i])}>
                <CardContent className="pt-6 text-center">
                  <div className="text-3xl mb-2">{PODIUM_LABELS[i]}</div>
                  <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                    {entry.member.name.slice(0, 1)}
                  </div>
                  <p className="mt-2 font-semibold">{entry.member.name}</p>
                  <p className="text-xs text-muted-foreground">{entry.member.role}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">请求数</p>
                      <p className="font-medium">{entry.totalRequests.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">成本</p>
                      <p className="font-medium">${entry.totalCost.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">成功率</p>
                      <p className="font-medium">{entry.successRate}%</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">排名变化</p>
                      <RankChange change={entry.rankChange} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Full Ranking Table */}
          {rest.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Trophy className="h-4 w-4" />
                  完整排名
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">排名</TableHead>
                      <TableHead>成员</TableHead>
                      <TableHead className="text-right">请求数</TableHead>
                      <TableHead className="text-right">Token</TableHead>
                      <TableHead className="text-right">成本</TableHead>
                      <TableHead className="text-right">成功率</TableHead>
                      <TableHead className="text-right">变化</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rest.map((entry) => (
                      <TableRow key={entry.member.id}>
                        <TableCell className="font-medium">{entry.rank}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{entry.member.name}</p>
                            <p className="text-xs text-muted-foreground">{entry.member.department}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{entry.totalRequests.toLocaleString()}</TableCell>
                        <TableCell className="text-right">{formatTokens(entry.totalTokens)}</TableCell>
                        <TableCell className="text-right">${entry.totalCost.toFixed(2)}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={entry.successRate >= 97 ? "default" : "secondary"}>
                            {entry.successRate}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right"><RankChange change={entry.rankChange} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
