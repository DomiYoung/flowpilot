import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Server,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer,
  Tooltip as RechartsTooltip, XAxis, YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useDashboardStats, useCostTrend, useBackendDist } from "@/hooks/useDashboardStats";

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function formatCost(n: number): string {
  return `$${n.toFixed(2)}`;
}

export default function DashboardPage(): React.ReactElement {
  const navigate = useNavigate();
  const { stats, isLoading: statsLoading } = useDashboardStats();
  const [trendDays, setTrendDays] = useState(7);
  const { data: costTrend } = useCostTrend(trendDays);
  const { data: backendDist } = useBackendDist();

  const successRate = stats.totalRequests > 0
    ? (stats.successCount / stats.totalRequests * 100).toFixed(1)
    : "0.0";

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">总览</p>
        <h2 className="text-2xl font-semibold">Dashboard</h2>
        <p className="text-sm text-muted-foreground">核心指标、成本趋势与提供商分布一览。</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总请求数</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statsLoading ? "..." : stats.totalRequests.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总 Token</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statsLoading ? "..." : formatTokens(stats.totalTokens)}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总成本</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statsLoading ? "..." : formatCost(stats.totalCost)}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">成功率</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statsLoading ? "..." : `${successRate}%`}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-base">成本趋势</CardTitle>
              <CardDescription>每日 API 调用成本</CardDescription>
            </div>
            <div className="flex gap-1">
              <Button variant={trendDays === 7 ? "default" : "ghost"} size="sm" onClick={() => setTrendDays(7)}>7天</Button>
              <Button variant={trendDays === 30 ? "default" : "ghost"} size="sm" onClick={() => setTrendDays(30)}>30天</Button>
            </div>
          </CardHeader>
          <CardContent>
            {costTrend.length === 0 ? (
              <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">暂无成本数据</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={costTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="day" tickFormatter={(v: string) => v.slice(5)} className="text-xs" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis tickFormatter={(v: number) => `$${v.toFixed(1)}`} className="text-xs" stroke="hsl(var(--muted-foreground))" fontSize={12} width={50} />
                  <RechartsTooltip
                    formatter={(value: number) => [`$${value.toFixed(2)}`, "成本"]}
                    labelFormatter={(label: string) => label}
                    contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: "6px", fontSize: "12px" }}
                  />
                  <Area type="monotone" dataKey="cost" stroke={CHART_COLORS[0]} fill={CHART_COLORS[0]} fillOpacity={0.2} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">提供商分布</CardTitle>
            <CardDescription>请求按提供商分组</CardDescription>
          </CardHeader>
          <CardContent>
            {backendDist.length === 0 ? (
              <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">暂无数据</div>
            ) : (
              <div className="space-y-3">
                {(() => {
                  const total = backendDist.reduce((sum: number, d: { count: number }) => sum + d.count, 0);
                  return backendDist.map((item: { backend: string; count: number }, i: number) => {
                    const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
                    return (
                      <div key={item.backend}>
                        <div className="flex justify-between mb-1 text-sm">
                          <span>{item.backend}</span>
                          <span className="text-muted-foreground">{pct}%</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full dark:bg-slate-800">
                          <div className="h-2 rounded-full" style={{ width: `${pct}%`, backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Navigation */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="cursor-pointer transition-colors hover:bg-accent/50" onClick={() => navigate("/requests")}>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <ClipboardList className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">请求日志</p>
              <p className="text-xs text-muted-foreground">查看请求详情与错误</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </CardContent>
        </Card>
        <Card className="cursor-pointer transition-colors hover:bg-accent/50" onClick={() => navigate("/usage")}>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">用量分析</p>
              <p className="text-xs text-muted-foreground">深入分析成本与性能</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </CardContent>
        </Card>
        <Card className="cursor-pointer transition-colors hover:bg-accent/50" onClick={() => navigate("/backends")}>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Server className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium">提供商管理</p>
              <p className="text-xs text-muted-foreground">管理账号与路由规则</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
