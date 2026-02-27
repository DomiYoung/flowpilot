import { useMemo, useState } from "react";
import { Copy, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface LoginPageProps {
  deviceId: string;
  onSubmit: (name: string) => Promise<void>;
}

export default function LoginPage({ deviceId, onSubmit }: LoginPageProps): React.ReactElement {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = useMemo(() => name.trim().length > 0 && !submitting, [name, submitting]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(name.trim());
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyDeviceId = async () => {
    await navigator.clipboard.writeText(deviceId);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background p-6">
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-primary/10" />
      <Card className="glass-panel relative w-full max-w-md">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            FP
          </div>
          <CardTitle className="text-2xl">FlowPilot</CardTitle>
          <CardDescription>输入姓名即可开始使用桌面端 AI 团队效能平台</CardDescription>
        </CardHeader>

        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label className="text-sm font-medium">姓名</label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="请输入你的姓名"
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">设备 ID</label>
              <div className="flex items-center gap-2 rounded-md border border-input bg-muted/40 px-3 py-2 text-sm">
                <span className="truncate">{deviceId}</span>
                <Button type="button" variant="ghost" size="icon" onClick={handleCopyDeviceId}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Button className="w-full" type="submit" disabled={!canSubmit}>
              {submitting ? "登录中..." : "登录"}
            </Button>

            <p className="text-center text-xs text-muted-foreground">首次使用将自动注册并绑定当前设备</p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
