import { useState } from "react";
import { Activity, Check, Copy, Eye, EyeOff, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useProxy } from "@/hooks/useProxy";
import { usePlanningMode } from "@/hooks/usePlanningMode";
import { useRoutingStrategy } from "@/hooks/useRoutingStrategy";
import type { RoutingStrategy } from "@/hooks/useRoutingStrategy";
import { query, getPreference, setPreference } from "@/lib/db";
import { useQuery, useQueryClient } from "@tanstack/react-query";

interface BackendHealthItem {
  backend: string;
  total: number;
  avgLatency: number;
  successRate: number;
}

async function fetchBackendHealth(): Promise<BackendHealthItem[]> {
  return query<BackendHealthItem>(
    `SELECT
       COALESCE(backend, 'unknown') as backend,
       count(*) as total,
       COALESCE(avg(latency_ms), 0) as avgLatency,
       COALESCE(sum(success) * 100.0 / count(*), 0) as successRate
     FROM proxy_requests
     WHERE COALESCE(requested_at, created_at) > datetime('now', '-1 day')
     GROUP BY backend
     ORDER BY total DESC`,
  );
}

export default function ProxySettingsPage(): React.ReactElement {
  const { status, isLoading: proxyLoading, start, stop } = useProxy();
  const { planningMode, isLoading: planningLoading, togglePlanningMode } = usePlanningMode();
  const { strategy, isLoading: strategyLoading, setStrategy } = useRoutingStrategy();
  const running = status?.running ?? false;
  const proxyBaseUrl = `http://localhost:${status?.port ?? 18765}`;
  const queryClient = useQueryClient();

  const healthQuery = useQuery({
    queryKey: ["local", "backend-health"],
    queryFn: fetchBackendHealth,
  });
  const backendHealth = healthQuery.data ?? [];

  // Proxy API Key
  const apiKeyQuery = useQuery({
    queryKey: ["local", "proxy-api-key"],
    queryFn: async () => {
      const pref = await getPreference("proxy_api_key");
      return pref?.value ?? null;
    },
  });
  const proxyApiKey = apiKeyQuery.data ?? null;
  const [keyVisible, setKeyVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const handleCopyKey = async () => {
    if (!proxyApiKey) return;
    await navigator.clipboard.writeText(proxyApiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerateKey = async () => {
    setRegenerating(true);
    try {
      const newKey = `fp-${crypto.randomUUID()}`;
      await setPreference("proxy_api_key", newKey);
      await queryClient.invalidateQueries({ queryKey: ["local", "proxy-api-key"] });
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">代理 / 代理设置</p>
        <h2 className="text-2xl font-semibold">代理设置</h2>
        <p className="text-sm text-muted-foreground">代理启停、端口配置与规划模式。</p>
      </div>

      {/* Proxy Status Card */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between space-y-0">
          <div>
            <CardTitle className="text-base">{running ? "代理运行中" : "代理已停止"}</CardTitle>
            <CardDescription>{status?.message ?? "正在读取代理状态..."}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={running ? "default" : "secondary"}>{running ? "Live" : "Stopped"}</Badge>
            <Button
              size="sm"
              variant={running ? "destructive" : "default"}
              onClick={running ? stop : start}
              disabled={proxyLoading}
            >
              {running ? "停止代理" : "启动代理"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-xl border bg-muted/40 p-3">
            <p className="text-xs text-muted-foreground">代理 Base URL</p>
            <p className="mt-1 break-all font-mono text-sm">{proxyBaseUrl}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border p-3">
              <p className="text-xs text-muted-foreground">端口</p>
              <p className="mt-1 text-lg font-semibold">{status?.port ?? 18765}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-xs text-muted-foreground">运行模式</p>
              <p className="mt-1 truncate text-lg font-semibold">{status?.mode ?? "default"}</p>
            </div>
            <div className="rounded-xl border p-3">
              <p className="text-xs text-muted-foreground">状态</p>
              <p className="mt-1 text-lg font-semibold">{running ? "运行中" : "已停止"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Proxy API Key */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">代理 API Key</CardTitle>
          <CardDescription>客户端需要携带此 Key 才能访问代理，支持 Authorization: Bearer 或 x-api-key header</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 rounded-md border bg-muted/50 px-3 py-2 font-mono text-sm">
              {proxyApiKey
                ? keyVisible
                  ? proxyApiKey
                  : `${proxyApiKey.slice(0, 6)}${"*".repeat(20)}`
                : "未生成"}
            </code>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setKeyVisible((v) => !v)}>
              {keyVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleCopyKey} disabled={!proxyApiKey}>
              {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
            </Button>
            <Button variant="outline" size="sm" onClick={handleRegenerateKey} disabled={regenerating}>
              <RefreshCw className="h-3.5 w-3.5 mr-1" />
              {regenerating ? "生成中..." : proxyApiKey ? "重新生成" : "生成"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            重新生成后，使用旧 Key 的客户端将无法访问代理，需要更新配置。
          </p>
        </CardContent>
      </Card>

      {/* Routing Strategy */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">路由策略</CardTitle>
          <CardDescription>选择请求分发到提供商的方式</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
            {([
              { value: "fill-first" as RoutingStrategy, label: "优先填满", desc: "按优先级顺序，先用满一个再切下一个" },
              { value: "round-robin" as RoutingStrategy, label: "轮询均衡", desc: "请求均匀分配到所有活跃提供商" },
            ]).map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={strategyLoading}
                onClick={async () => { await setStrategy(opt.value); }}
                className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                  strategy === opt.value
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {strategy === "fill-first"
              ? "按优先级顺序使用提供商，优先消耗高优先级账号的额度"
              : "请求均匀分配到所有活跃提供商，实现负载均衡"}
          </p>
        </CardContent>
      </Card>

      {/* Backend Health */}
      {backendHealth.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">提供商健康监控</CardTitle>
            <CardDescription>最近 24 小时各提供商的延迟与成功率</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
            {backendHealth.map((item) => (
              <div key={item.backend} className="rounded-xl border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-muted-foreground" />
                    <span className="truncate text-sm font-medium">{item.backend}</span>
                  </div>
                  <Badge
                    variant={
                      item.successRate >= 95
                        ? "default"
                        : item.successRate >= 80
                          ? "secondary"
                          : "destructive"
                    }
                  >
                    {item.successRate >= 95 ? "Healthy" : item.successRate >= 80 ? "Degraded" : "Down"}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">Latency</p>
                    <p className="mt-1 text-sm font-semibold">{Math.round(item.avgLatency)}ms</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">Success rate</p>
                    <p className="mt-1 text-sm font-semibold">{Math.round(item.successRate)}%</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Planning Mode */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">规划模式</CardTitle>
          <CardDescription>开启后，代理会根据能力标签智能路由请求</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <p className="text-sm font-medium">{planningMode ? "规划模式已开启" : "基础模式"}</p>
              <p className="text-xs text-muted-foreground">
                {planningMode
                  ? "请求将根据能力标签（reasoning/coding/lightweight）路由到不同提供商"
                  : "所有请求按优先级顺序路由到提供商"}
              </p>
            </div>
            <Switch
              checked={planningMode}
              onCheckedChange={async () => { await togglePlanningMode(); }}
              disabled={planningLoading}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}