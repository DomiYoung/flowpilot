import { useState } from "react";
import { ArrowRight, Loader2, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useRoutingRules } from "@/hooks/useRoutingRules";
import type { RoutingRule } from "@/hooks/useRoutingRules";

const CAPABILITY_OPTIONS = [
  { value: "reasoning", label: "Reasoning (推理)" },
  { value: "coding", label: "Coding (编程)" },
  { value: "lightweight", label: "Lightweight (轻量级)" },
  { value: "vision", label: "Vision (视觉)" },
  { value: "creative", label: "Creative (创意)" },
];

function AddRuleForm({ onAdd, onCancel }: { onAdd: (rule: Omit<RoutingRule, "id">) => void; onCancel: () => void }) {
  const [capabilities, setCapabilities] = useState<string[]>([]);
  const [backendsText, setBackendsText] = useState("");

  const toggleCapability = (value: string) => {
    setCapabilities((prev) =>
      prev.includes(value) ? prev.filter((c) => c !== value) : [...prev, value],
    );
  };

  const handleSubmit = () => {
    const backends = backendsText
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (capabilities.length === 0 || backends.length === 0) return;
    onAdd({ capabilities, backends });
    setCapabilities([]);
    setBackendsText("");
  };

  return (
    <div className="space-y-3 border-t px-5 py-4">
      <div className="space-y-1.5">
        <p className="text-sm font-medium">能力标签</p>
        <div className="flex flex-wrap gap-2">
          {CAPABILITY_OPTIONS.map((opt) => (
            <Badge
              key={opt.value}
              variant={capabilities.includes(opt.value) ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => toggleCapability(opt.value)}
            >
              {opt.label}
            </Badge>
          ))}
        </div>
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-medium">提供商序列（逗号或空格分隔）</p>
        <input
          type="text"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder="main-proxy, cursorhub, zhipu"
          value={backendsText}
          onChange={(e) => setBackendsText(e.target.value)}
        />
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={handleSubmit} disabled={capabilities.length === 0 || backendsText.trim() === ""}>
          确认添加
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}>
          取消
        </Button>
      </div>
    </div>
  );
}

function capabilityLabel(value: string): string {
  return CAPABILITY_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export default function RoutingPage({ embedded }: { embedded?: boolean }): React.ReactElement {
  const { config, isLoading, isDirty, addRule, removeRule, setAutoRetry, save, reset } = useRoutingRules();
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await save();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {!embedded && (
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold">路由配置</h2>
        <p className="text-sm text-muted-foreground">管理请求路由规则、模型映射与 fallback 策略</p>
      </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          加载中...
        </div>
      ) : (
        <>
          {/* Routing rules card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">路由规则</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {config.rules.length === 0 && !adding ? (
                <div className="px-5 pb-4 text-sm text-muted-foreground">
                  暂无路由规则，点击下方按钮添加。
                </div>
              ) : (
                <div className="divide-y">
                  {config.rules.map((rule) => (
                    <div key={rule.id} className="flex items-center justify-between px-5 py-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex flex-wrap gap-1.5">
                          {rule.capabilities.map((cap) => (
                            <Badge key={cap} variant="secondary">
                              {capabilityLabel(cap)}
                            </Badge>
                          ))}
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {rule.backends.join(" → ")}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={() => removeRule(rule.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {adding ? (
                <AddRuleForm
                  onAdd={(rule) => {
                    addRule(rule);
                    setAdding(false);
                  }}
                  onCancel={() => setAdding(false)}
                />
              ) : (
                <div className="border-t px-5 py-3">
                  <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    添加路由规则
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Advanced settings card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">高级设置</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">失败后自动重试其他提供商</p>
                  <p className="text-xs text-muted-foreground">
                    当请求某个提供商失败时，自动尝试路由规则中的下一个提供商
                  </p>
                </div>
                <Switch checked={config.autoRetry} onCheckedChange={setAutoRetry} />
              </div>
            </CardContent>
          </Card>

          {/* Footer buttons */}
          <div className="flex items-center justify-end gap-3">
            <Button variant="outline" disabled={!isDirty} onClick={reset}>
              取消
            </Button>
            <Button disabled={!isDirty || saving} onClick={handleSave}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              保存
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
