import { useState } from "react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer,
  Tooltip as RechartsTooltip, XAxis, YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Activity, DollarSign, Percent, Zap } from "lucide-react";
import { useUsageStats } from "@/hooks/useUsageStats";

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

export default function UsagePage(): React.ReactElement {
  const [days, setDays] = useState(7);
  const { data, isLoading } = useUsageStats(days);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">分析 / 用量分析</p>
          <h2 className="text-2xl font-semibold">用量分析</h2>
          <p className="text-sm text-muted-foreground">深入分析成本、Token 消耗与提供商性能。</p>
        </div>
        <div className="flex gap-1">
          {[1, 7, 30].map((d) => (
            <Button key={d} variant={days === d ? "default" : "ghost"} size="sm" onClick={() => setDays(d)}>
              {d === 1 ? "今天" : `${d}天`}
            </Button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总成本</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : formatCost(data.totalCost)}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总 Token</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : formatTokens(data.totalTokens)}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">缓存命中率</CardTitle>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : `${(data.cacheHitRate * 100).toFixed(1)}%`}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">请求数</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "..." : data.totalRequests.toLocaleString()}</div>
          </CardContent>
        </Card>
      </div>

      {/* Cost Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">成本趋势</CardTitle>
          <CardDescription>每日 API 调用成本</CardDescription>
        </CardHeader>
        <CardContent>
          {data.costTrend.length === 0 ? (
            <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">暂无数据</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={data.costTrend}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="day" tickFormatter={(v: string) => v.slice(5)} className="text-xs" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis tickFormatter={(v: number) => `$${v.toFixed(1)}`} className="text-xs" stroke="hsl(var(--muted-foreground))" fontSize={12} width={50} />
                <RechartsTooltip
                  formatter={(value: number) => [`$${value.toFixed(2)}`, "成本"]}
                  contentStyle={{ backgroundColor: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: "6px", fontSize: "12px" }}
                />
                <Area type="monotone" dataKey="cost" stroke={CHART_COLORS[0]} fill={CHART_COLORS[0]} fillOpacity={0.2} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Model + Backend tables */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">模型效率对比</CardTitle>
          </CardHeader>
          <CardContent>
            {data.modelStats.length === 0 ? (
              <div className="text-sm text-muted-foreground">暂无数据</div>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-2 font-medium">模型</th>
                      <th className="pb-2 font-medium text-right">请求数</th>
                      <th className="pb-2 font-medium text-right">速度</th>
                      <th className="pb-2 font-medium text-right">成功率</th>
                      <th className="pb-2 font-medium text-right">成本</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.modelStats.map((m) => (
                      <tr key={m.model} className="border-b last:border-0">
                        <td className="py-2 max-w-[150px] truncate">{m.model}</td>
                        <td className="py-2 text-right">{m.requests}</td>
                        <td className="py-2 text-right">{m.tokensPerSec.toFixed(0)} t/s</td>
                        <td className="py-2 text-right">{m.successRate.toFixed(0)}%</td>
                        <td className="py-2 text-right">{formatCost(m.totalCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">提供商性能对比</CardTitle>
          </CardHeader>
          <CardContent>
            {data.backendStats.length === 0 ? (
              <div className="text-sm text-muted-foreground">暂无数据</div>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-2 font-medium">提供商</th>
                      <th className="pb-2 font-medium text-right">请求数</th>
                      <th className="pb-2 font-medium text-right">延迟</th>
                      <th className="pb-2 font-medium text-right">成功率</th>
                      <th className="pb-2 font-medium text-right">成本</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.backendStats.map((b) => (
                      <tr key={b.backend} className="border-b last:border-0">
                        <td className="py-2">{b.backend}</td>
                        <td className="py-2 text-right">{b.requests}</td>
                        <td className="py-2 text-right">{Math.round(b.avgLatency)}ms</td>
                        <td className="py-2 text-right">{b.successRate.toFixed(0)}%</td>
                        <td className="py-2 text-right">{formatCost(b.totalCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Week over Week */}
      {data.weekOverWeek && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">周环比</CardTitle>
            <CardDescription>本周 vs 上周</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { label: "成本", value: data.weekOverWeek.costChange },
                { label: "Token", value: data.weekOverWeek.tokenChange },
                { label: "请求", value: data.weekOverWeek.requestChange },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border p-4 text-center">
                  <p className="text-xs text-muted-foreground">{item.label}变化</p>
                  <p className={`mt-1 text-lg font-semibold ${item.value > 0 ? "text-red-500" : item.value < 0 ? "text-green-500" : ""}`}>
                    {item.value >= 0 ? "+" : ""}{(item.value * 100).toFixed(1)}%
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}