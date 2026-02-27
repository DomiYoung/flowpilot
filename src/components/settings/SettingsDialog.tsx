import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { useTheme } from "@/hooks/useTheme";
import { useFontSize, type FontSize } from "@/hooks/useFontSize";
import { getPreference, setPreference } from "@/lib/db";
import { testTeamApiConnection } from "@/lib/api";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const RETENTION_OPTIONS = [
  { label: "7天", value: "7" },
  { label: "15天", value: "15" },
  { label: "30天", value: "30" },
  { label: "90天", value: "90" },
  { label: "永久保留", value: "forever" },
] as const;

const FONT_OPTIONS: { label: string; value: FontSize }[] = [
  { label: "Aa 小", value: "small" },
  { label: "Aa 中", value: "medium" },
  { label: "Aa 大", value: "large" },
];

async function loadSettingsFromDb() {
  const [proxyPort, autoStart, reporting, retention, teamApiUrl, teamApiEnabled] = await Promise.all([
    getPreference("proxy_port"),
    getPreference("auto_start_proxy"),
    getPreference("usage_reporting"),
    getPreference("retention_days"),
    getPreference("team_api_url"),
    getPreference("team_api_enabled"),
  ]);
  return {
    proxyPort: proxyPort?.value ?? "4321",
    autoStartProxy: autoStart?.value === "true",
    usageReporting: reporting?.value === "true",
    retentionDays: retention?.value ?? "30",
    teamApiUrl: teamApiUrl?.value ?? "",
    teamApiEnabled: teamApiEnabled?.value === "true",
  };
}

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps): React.ReactElement {
  const { resolvedTheme, setTheme } = useTheme();
  const { fontSize, setFontSize } = useFontSize();

  const [autoStartProxy, setAutoStartProxy] = useState(false);
  const [usageReporting, setUsageReporting] = useState(false);
  const [retentionDays, setRetentionDays] = useState("30");
  const [proxyPort, setProxyPort] = useState("4321");
  const [saving, setSaving] = useState(false);
  const [teamApiUrl, setTeamApiUrl] = useState("");
  const [teamApiEnabled, setTeamApiEnabled] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<boolean | null>(null);

  const settingsQuery = useQuery({
    queryKey: ["local", "settings-dialog"],
    queryFn: loadSettingsFromDb,
    enabled: open,
  });

  useEffect(() => {
    if (settingsQuery.data) {
      setProxyPort(settingsQuery.data.proxyPort);
      setAutoStartProxy(settingsQuery.data.autoStartProxy);
      setUsageReporting(settingsQuery.data.usageReporting);
      setRetentionDays(settingsQuery.data.retentionDays);
      setTeamApiUrl(settingsQuery.data.teamApiUrl);
      setTeamApiEnabled(settingsQuery.data.teamApiEnabled);
      setConnectionResult(null);
    }
  }, [settingsQuery.data]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      await Promise.all([
        setPreference("auto_start_proxy", autoStartProxy ? "true" : "false"),
        setPreference("usage_reporting", usageReporting ? "true" : "false"),
        setPreference("retention_days", retentionDays),
        setPreference("team_api_url", teamApiUrl),
        setPreference("team_api_enabled", teamApiEnabled ? "true" : "false"),
      ]);
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }, [autoStartProxy, usageReporting, retentionDays, teamApiUrl, teamApiEnabled, onOpenChange]);

  const handleTestConnection = useCallback(async () => {
    if (!teamApiUrl) return;
    setTestingConnection(true);
    setConnectionResult(null);
    try {
      const ok = await testTeamApiConnection(teamApiUrl);
      setConnectionResult(ok);
    } finally {
      setTestingConnection(false);
    }
  }, [teamApiUrl]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>设置</DialogTitle>
          <DialogDescription className="sr-only">应用设置</DialogDescription>
        </DialogHeader>

        {/* Section 1: 外观 */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">外观</h3>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">主题</span>
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant={resolvedTheme === "light" ? "default" : "outline"}
                  onClick={() => setTheme("light")}
                >
                  浅色
                </Button>
                <Button
                  size="sm"
                  variant={resolvedTheme === "dark" ? "default" : "outline"}
                  onClick={() => setTheme("dark")}
                >
                  深色
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">字体大小</span>
              <div className="flex gap-1">
                {FONT_OPTIONS.map((opt) => (
                  <Button
                    key={opt.value}
                    size="sm"
                    variant={fontSize === opt.value ? "default" : "outline"}
                    onClick={() => setFontSize(opt.value)}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Section 2: 代理 */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">代理</h3>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">代理端口</span>
              <span className="text-sm text-muted-foreground">{proxyPort}（自动检测占用并切换）</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm">启动时自动开启代理</span>
              <Switch checked={autoStartProxy} onCheckedChange={setAutoStartProxy} />
            </div>
          </div>
        </div>

        <Separator />

        {/* Section 3: 数据 */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">数据</h3>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">每日用量上报</span>
              <Switch checked={usageReporting} onCheckedChange={setUsageReporting} />
            </div>

            <div className="space-y-2">
              <span className="text-sm">请求保留天数</span>
              <div className="flex flex-wrap gap-1">
                {RETENTION_OPTIONS.map((opt) => (
                  <Button
                    key={opt.value}
                    size="sm"
                    variant={retentionDays === opt.value ? "default" : "outline"}
                    onClick={() => setRetentionDays(opt.value)}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Section 4: 团队 API */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">团队 API</h3>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">启用团队 API</span>
              <Switch checked={teamApiEnabled} onCheckedChange={setTeamApiEnabled} />
            </div>

            <div className="space-y-1.5">
              <span className="text-sm">API 地址</span>
              <div className="flex gap-2">
                <Input
                  placeholder="http://192.168.1.100:8080"
                  value={teamApiUrl}
                  onChange={(e) => {
                    setTeamApiUrl(e.target.value);
                    setConnectionResult(null);
                  }}
                  className="flex-1"
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!teamApiUrl || testingConnection}
                  onClick={handleTestConnection}
                >
                  {testingConnection ? "测试中..." : "测试连接"}
                </Button>
              </div>
              {connectionResult !== null && (
                <p className={`text-xs ${connectionResult ? "text-green-600" : "text-red-500"}`}>
                  {connectionResult ? "连接成功" : "连接失败，请检查地址"}
                </p>
              )}
              {!teamApiEnabled && (
                <p className="text-xs text-muted-foreground">未启用时使用 Mock 数据</p>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
