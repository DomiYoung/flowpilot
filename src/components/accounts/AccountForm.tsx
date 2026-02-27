import { useCallback, useMemo, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PROVIDERS, getProvider } from "@/lib/providers";
import { testConnection } from "@/lib/proxy-client";
import type { TestResult } from "@/lib/proxy-client";
import type {
  Account,
  AccountModelConfig,
  BaseModelMap,
  BaseModelTier,
  PlanningModelMap,
  PlanningModelMode,
} from "@/types/database";
import type { AccountFormValue } from "@/hooks/useAccounts";

interface AccountFormProps {
  initial?: Account;
  onSubmit: (value: AccountFormValue) => Promise<void>;
  onCancel?: () => void;
}

type ModelPickerTarget =
  | { section: "base"; key: BaseModelTier }
  | { section: "planning"; key: PlanningModelMode };

const BASE_LABELS: Record<BaseModelTier, string> = {
  opus: "Opus",
  sonnet: "Sonnet",
  haiku: "Haiku",
};

const BASE_ORDER: readonly BaseModelTier[] = ["opus", "sonnet", "haiku"] as const;

const PLANNING_LABELS: Record<PlanningModelMode, string> = {
  reasoning: "Reasoning",
  coding: "Coding",
  lightweight: "Lightweight",
};

const PLANNING_ORDER: readonly PlanningModelMode[] = ["reasoning", "coding", "lightweight"] as const;

const KNOWN_MODELS: readonly string[] = [
  "claude-opus-4-6",
  "claude-sonnet-4-5-20250929",
  "claude-haiku-4-5-20251001",
  "gpt-4o",
  "gpt-4o-mini",
  "o3",
  "o4-mini",
  "codex-mini-latest",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
  "deepseek-chat",
  "deepseek-reasoner",
  "qwen-max",
  "qwen-turbo",
  "glm-4-flash",
] as const;

function normalizeModelValue(raw: string | undefined | null): string | undefined {
  if (!raw) return undefined;
  const value = raw.trim();
  return value.length > 0 ? value : undefined;
}

function parseModeModels(raw: string | null | undefined): AccountModelConfig {
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};

    const root = parsed as Record<string, unknown>;
    const baseSource =
      root.base && typeof root.base === "object" ? (root.base as Record<string, unknown>) : root;
    const planningSource =
      root.planning && typeof root.planning === "object"
        ? (root.planning as Record<string, unknown>)
        : root;

    const base: BaseModelMap = {};
    const planning: PlanningModelMap = {};

    for (const tier of BASE_ORDER) {
      const sourceValue = baseSource[tier];
      const value = normalizeModelValue(typeof sourceValue === "string" ? sourceValue : undefined);
      if (value) {
        base[tier] = value;
      }
    }

    for (const mode of PLANNING_ORDER) {
      const sourceValue = planningSource[mode];
      const value = normalizeModelValue(typeof sourceValue === "string" ? sourceValue : undefined);
      if (value) {
        planning[mode] = value;
      }
    }

    return {
      base: Object.keys(base).length > 0 ? base : undefined,
      planning: Object.keys(planning).length > 0 ? planning : undefined,
    };
  } catch {
    return {};
  }
}

export function AccountForm({ initial, onSubmit, onCancel }: AccountFormProps): React.ReactElement {
  const [provider, setProvider] = useState(initial?.provider ?? "custom");
  const [name, setName] = useState(initial?.name ?? "");
  const [baseUrl, setBaseUrl] = useState(initial?.base_url ?? "");
  const [apiKey, setApiKey] = useState(initial?.api_key ?? "");
  const [apiFormat, setApiFormat] = useState<"openai" | "anthropic">(initial?.api_format ?? "openai");
  const [authType, setAuthType] = useState<"api-key" | "bearer">(initial?.auth_type ?? "api-key");
  const [targetModel, setTargetModel] = useState(initial?.target_model ?? "");
  const [modeModels, setModeModels] = useState<AccountModelConfig>(() => parseModeModels(initial?.mode_models));
  const [sortOrder, setSortOrder] = useState<number>(initial?.sort_order ?? 0);
  const [submitting, setSubmitting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [modelPickerTarget, setModelPickerTarget] = useState<ModelPickerTarget>({
    section: "planning",
    key: "reasoning",
  });

  const isCustom = provider === "custom";

  const setBaseModel = useCallback((tier: BaseModelTier, rawValue: string) => {
    const value = normalizeModelValue(rawValue);

    setModeModels((prev) => {
      const current = prev.base ?? {};
      const nextBase: BaseModelMap = value
        ? { ...current, [tier]: value }
        : Object.fromEntries(Object.entries(current).filter(([key]) => key !== tier));

      return {
        ...prev,
        base: Object.keys(nextBase).length > 0 ? nextBase : undefined,
      };
    });
  }, []);

  const setPlanningModel = useCallback((mode: PlanningModelMode, rawValue: string) => {
    const value = normalizeModelValue(rawValue);

    setModeModels((prev) => {
      const current = prev.planning ?? {};
      const nextPlanning: PlanningModelMap = value
        ? { ...current, [mode]: value }
        : Object.fromEntries(Object.entries(current).filter(([key]) => key !== mode));

      return {
        ...prev,
        planning: Object.keys(nextPlanning).length > 0 ? nextPlanning : undefined,
      };
    });

    if (mode === "reasoning") {
      setTargetModel(value ?? "");
    }
  }, []);

  const handleProviderChange = useCallback(
    (id: string) => {
      setProvider(id);
      const preset = getProvider(id);
      if (!preset) return;

      if (preset.baseUrl) setBaseUrl(preset.baseUrl);
      setApiFormat(preset.apiFormat);
      setAuthType(preset.authType);

      if (preset.defaultModel) {
        setTargetModel(preset.defaultModel);
        setModeModels((prev) => ({
          ...prev,
          planning: {
            ...(prev.planning ?? {}),
            reasoning: prev.planning?.reasoning ?? preset.defaultModel,
            coding: prev.planning?.coding ?? preset.defaultModel,
            lightweight: prev.planning?.lightweight ?? preset.defaultModel,
          },
        }));
      }

      if (!name.trim()) setName(preset.name);
    },
    [name],
  );

  const canSubmit = useMemo(() => {
    return name.trim().length > 0 && baseUrl.trim().length > 0 && apiKey.trim().length > 0 && !submitting;
  }, [name, baseUrl, apiKey, submitting]);

  const canTest = useMemo(() => {
    return baseUrl.trim().length > 0 && apiKey.trim().length > 0 && !testing;
  }, [baseUrl, apiKey, testing]);

  const canSubmitModelMode = useMemo(() => {
    return Boolean((modeModels.planning?.reasoning ?? targetModel).trim());
  }, [modeModels.planning?.reasoning, targetModel]);

  const handleTest = useCallback(async () => {
    if (!canTest) return;

    setTesting(true);
    setTestResult(null);
    try {
      const result = await testConnection({
        base_url: baseUrl.trim(),
        api_key: apiKey.trim(),
        api_format: apiFormat,
        auth_type: authType,
        target_model: targetModel.trim() || null,
      });

      const testedModel = normalizeModelValue(result.model ?? targetModel);
      if (testedModel) {
        const hasCustomTargetModel = Boolean(targetModel.trim());
        if (!hasCustomTargetModel) {
          setTargetModel(testedModel);
        }

        setModeModels((prev) => ({
          ...prev,
          planning: {
            ...(prev.planning ?? {}),
            reasoning: prev.planning?.reasoning ?? testedModel,
            coding: prev.planning?.coding ?? testedModel,
            lightweight: prev.planning?.lightweight ?? testedModel,
          },
        }));
      }

      setTestResult(result);
    } catch (err) {
      setTestResult({
        success: false,
        statusCode: null,
        latencyMs: 0,
        errorMessage: err instanceof Error ? err.message : "Unknown error",
        model: null,
      });
    } finally {
      setTesting(false);
    }
  }, [canTest, baseUrl, apiKey, apiFormat, authType, targetModel]);

  const openModelPicker = useCallback((target: ModelPickerTarget) => {
    setModelPickerTarget(target);
    setModelPickerOpen(true);
  }, []);

  const closeModelPicker = useCallback(() => {
    setModelPickerOpen(false);
  }, []);

  const selectKnownModel = useCallback(
    (model: string) => {
      if (modelPickerTarget.section === "base") {
        setBaseModel(modelPickerTarget.key, model);
      } else {
        setPlanningModel(modelPickerTarget.key, model);
      }
      closeModelPicker();
    },
    [modelPickerTarget, setBaseModel, setPlanningModel, closeModelPicker],
  );

  const clearModel = useCallback(
    (target: ModelPickerTarget) => {
      if (target.section === "base") {
        setBaseModel(target.key, "");
      } else {
        setPlanningModel(target.key, "");
      }
    },
    [setBaseModel, setPlanningModel],
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    const normalizedTargetModel = normalizeModelValue(targetModel) ?? "";

    const base: BaseModelMap = {};
    for (const tier of BASE_ORDER) {
      const value = normalizeModelValue(modeModels.base?.[tier]);
      if (value) {
        base[tier] = value;
      }
    }

    const planning: PlanningModelMap = {};
    const reasoningValue = normalizeModelValue(modeModels.planning?.reasoning ?? normalizedTargetModel);
    if (reasoningValue) {
      planning.reasoning = reasoningValue;
    }

    for (const mode of PLANNING_ORDER) {
      if (mode === "reasoning") continue;
      const value = normalizeModelValue(modeModels.planning?.[mode]);
      if (value) {
        planning[mode] = value;
      }
    }

    setSubmitting(true);
    try {
      await onSubmit({
        id: initial?.id,
        name: name.trim(),
        base_url: baseUrl.trim(),
        api_key: apiKey.trim(),
        api_format: apiFormat,
        auth_type: authType,
        target_model: reasoningValue ?? normalizedTargetModel,
        mode_models: {
          base: Object.keys(base).length > 0 ? base : undefined,
          planning: Object.keys(planning).length > 0 ? planning : undefined,
        },
        provider,
        is_active: initial ? initial.is_active === 1 : true,
        sort_order: sortOrder,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const modelPickerLabel =
    modelPickerTarget.section === "base"
      ? BASE_LABELS[modelPickerTarget.key]
      : PLANNING_LABELS[modelPickerTarget.key];

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <div className="space-y-1.5">
        <Label>厂商</Label>
        <Select value={provider} onValueChange={handleProviderChange}>
          <SelectTrigger>
            <SelectValue placeholder="选择厂商" />
          </SelectTrigger>
          <SelectContent>
            {PROVIDERS.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="账号名称" />
      <Input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="Base URL" disabled={!isCustom} />
      <Input value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="API Key" type="password" />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>API 格式</Label>
          <Select value={apiFormat} onValueChange={(v: "openai" | "anthropic") => setApiFormat(v)} disabled={!isCustom}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="openai">openai</SelectItem>
              <SelectItem value="anthropic">anthropic</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>认证方式</Label>
          <Select value={authType} onValueChange={(v: "api-key" | "bearer") => setAuthType(v)} disabled={!isCustom}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="api-key">api-key</SelectItem>
              <SelectItem value="bearer">bearer</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Input
        value={targetModel}
        onChange={(e) => {
          const value = e.target.value;
          setTargetModel(value);
          setPlanningModel("reasoning", value);
        }}
        placeholder="默认模型（reasoning）"
      />

      <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <Label>基础模式模型</Label>
            <p className="text-xs text-muted-foreground">为 Opus / Sonnet / Haiku 分别配置模型</p>
          </div>
          <Badge variant="secondary" className="text-xs">
            Base
          </Badge>
        </div>

        <div className="space-y-2">
          {BASE_ORDER.map((tier) => {
            const value = modeModels.base?.[tier] ?? "";

            return (
              <div key={tier} className="rounded-md border bg-background/80 p-2">
                <div className="mb-2 text-xs font-medium text-muted-foreground">{BASE_LABELS[tier]}</div>
                <div className="flex items-center gap-2">
                  <Input
                    value={value}
                    onChange={(e) => setBaseModel(tier, e.target.value)}
                    placeholder={`选择 ${BASE_LABELS[tier]} 模型`}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={() => openModelPicker({ section: "base", key: tier })}>
                    预置
                  </Button>
                  {value ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => clearModel({ section: "base", key: tier })}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <Label>规划模式模型</Label>
            <p className="text-xs text-muted-foreground">为 reasoning / coding / lightweight 配置模型</p>
          </div>
          <Badge variant="secondary" className="text-xs">
            Planning
          </Badge>
        </div>

        <div className="space-y-2">
          {PLANNING_ORDER.map((mode) => {
            const value = mode === "reasoning" ? modeModels.planning?.reasoning ?? targetModel : modeModels.planning?.[mode] ?? "";

            return (
              <div key={mode} className="rounded-md border bg-background/80 p-2">
                <div className="mb-2 text-xs font-medium text-muted-foreground">{PLANNING_LABELS[mode]}</div>
                <div className="flex items-center gap-2">
                  <Input
                    value={value}
                    onChange={(e) => setPlanningModel(mode, e.target.value)}
                    placeholder={`选择 ${PLANNING_LABELS[mode]} 模型`}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openModelPicker({ section: "planning", key: mode })}
                  >
                    预置
                  </Button>
                  {value ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => clearModel({ section: "planning", key: mode })}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {!canSubmitModelMode ? <p className="text-xs text-amber-600">建议至少配置 reasoning 模型。</p> : null}
      </div>

      <Input
        value={String(sortOrder)}
        onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
        placeholder="排序"
        type="number"
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" disabled={!canTest} onClick={handleTest}>
              {testing ? "测试中..." : "测试连接"}
            </Button>
            {testResult ? (
              testResult.success ? (
                <Badge variant="default" className="bg-green-600 text-xs">
                  成功 {testResult.latencyMs}ms
                </Badge>
              ) : (
                <Badge variant="destructive" className="text-xs">
                  连接失败
                </Badge>
              )
            ) : null}
          </div>

          <div className="flex gap-2">
            {onCancel ? (
              <Button type="button" variant="outline" onClick={onCancel}>
                取消
              </Button>
            ) : null}
            <Button type="submit" disabled={!canSubmit}>
              {submitting ? "保存中..." : "保存账号"}
            </Button>
          </div>
        </div>

        {testResult && !testResult.success ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-medium text-destructive">测试连接错误详情</p>
              <Button type="button" variant="ghost" size="sm" onClick={() => setTestResult(null)}>
                关闭
              </Button>
            </div>
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded bg-destructive/5 p-2 text-xs text-destructive/90">
              {testResult.errorMessage ?? "连接失败"}
            </pre>
          </div>
        ) : null}
      </div>

      <Dialog
        open={modelPickerOpen}
        onOpenChange={(open) => {
          setModelPickerOpen(open);
          if (!open) {
            setModelPickerTarget({ section: "planning", key: "reasoning" });
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>选择 {modelPickerLabel} 模型</DialogTitle>
            <DialogDescription>已内置当前常见模型，也可手动输入自定义模型。</DialogDescription>
          </DialogHeader>

          <div className="max-h-80 space-y-2 overflow-auto pr-1">
            {KNOWN_MODELS.map((model) => (
              <button
                key={model}
                type="button"
                className="w-full rounded-md border px-3 py-2 text-left text-sm hover:bg-accent"
                onClick={() => selectKnownModel(model)}
              >
                {model}
              </button>
            ))}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeModelPicker}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
