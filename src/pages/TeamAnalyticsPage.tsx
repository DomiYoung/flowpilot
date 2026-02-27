import { useState } from "react";
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip as RechartsTooltip, XAxis, YAxis,
} from "recharts";
import { BarChart3, Hash, TrendingDown, TrendingUp, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTeamAnalytics } from "@/hooks/useTeamAnalytics";
import { TeamApiStatus } from "@/components/team/TeamApiStatus";

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
];

const DAY_OPTIONS = [
  { label: "7天", value: 7 },
  { label: "14天", value: 14 },
  { label: "30天", value: 30 },
];

function formatValue(value: number, unit: string): string {
  if (unit === "tokens") {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  }
  if (unit === "USD") return `$${value.toFixed(2)}`;
  return value.toLocaleString();
}

export default function TeamAnalyticsPage(): React.ReactElement {
  const [days, setDays] = useState(7);
  const { data, isLoading } = useTeamAnalytics(days);

  if (isLoading) {
    return <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">团队效能</p>
          <h2 className="text-2xl font-semibold">团队分析</h2>
          <p className="text-sm text-muted-foreground">团队 AI 使用数据与能力覆盖分析</p>
        </div>
        <div className="flex items-center gap-2">
          <TeamApiStatus />
          {DAY_OPTIONS.map((opt) => (
            <Button key={opt.value} variant={days === opt.value ? "default" : "ghost"} size="sm" onClick={() => setDays(opt.value)}>
              {opt.label}
            </Button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {data.kpis.map((kpi) => (
          <Card key={kpi.label} className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.label}</CardTitle>
              {kpi.label.includes("成员") ? (
                <Users className="h-4 w-4 text-muted-foreground" />
              ) : (
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              )}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatValue(kpi.value, kpi.unit)}</div>
              <div className="flex items-center gap-1 mt-1">
                {kpi.change >= 0 ? (
                  <TrendingUp className="h-3 w-3 text-green-600" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-red-500" />
                )}
                <span className={`text-xs ${kpi.change >= 0 ? "text-green-600" : "text-red-500"}`}>
                  {kpi.change >= 0 ? "+" : ""}{kpi.change}%
                </span>
                <span className="text-xs text-muted-foreground">vs 上期</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Daily Usage Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">每日使用量</CardTitle>
          <CardDescription>请求数与成本趋势</CardDescription>
        </CardHeader>
        <CardContent>
          {data.dailyUsage.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">暂无数据</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.dailyUsage}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="day" tickFormatter={(v: string) => v.slice(5)} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis yAxisId="left" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis yAxisId="right" orientation="right" tickFormatter={(v: number) => `$${v}`} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: "6px", fontSize: "12px" }}
                />
                <Bar yAxisId="left" dataKey="requests" name="请求数" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="cost" name="成本 ($)" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Skill Coverage + Frequent Prompts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">能力覆盖</CardTitle>
            <CardDescription>团队成员 AI 使用场景分布</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.skillCoverage.map((sc) => {
              const pct = Math.round((sc.memberCount / sc.totalMembers) * 100);
              return (
                <div key={sc.skill}>
                  <div className="flex justify-between mb-1 text-sm">
                    <span>{sc.skill}</span>
                    <span className="text-muted-foreground">{sc.memberCount}/{sc.totalMembers}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full dark:bg-slate-800">
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">高频提示词</CardTitle>
            <CardDescription>团队最常使用的提示词</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.frequentPrompts.map((fp, i) => (
              <div key={i} className="flex items-center gap-3 rounded-lg border p-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                  <Hash className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{fp.prompt}</p>
                  <p className="text-xs text-muted-foreground">最近使用: {fp.lastUsed}</p>
                </div>
                <Badge variant="secondary">{fp.count} 次</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
