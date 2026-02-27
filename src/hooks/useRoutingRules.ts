import { useCallback, useEffect, useState } from "react";
import { getPreference, setPreference } from "@/lib/db";

const ROUTING_RULES_KEY = "routing_rules";

export interface RoutingRule {
  id: string;
  capabilities: string[];
  backends: string[];
}

export interface RoutingConfig {
  rules: RoutingRule[];
  autoRetry: boolean;
}

const DEFAULT_CONFIG: RoutingConfig = {
  rules: [],
  autoRetry: true,
};

export function useRoutingRules(): {
  config: RoutingConfig;
  isLoading: boolean;
  isDirty: boolean;
  addRule: (rule: Omit<RoutingRule, "id">) => void;
  removeRule: (id: string) => void;
  setAutoRetry: (value: boolean) => void;
  save: () => Promise<void>;
  reset: () => void;
} {
  const [config, setConfig] = useState<RoutingConfig>(DEFAULT_CONFIG);
  const [savedConfig, setSavedConfig] = useState<RoutingConfig>(DEFAULT_CONFIG);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const pref = await getPreference(ROUTING_RULES_KEY);
        if (!cancelled && pref) {
          const parsed = JSON.parse(pref.value) as RoutingConfig;
          setConfig(parsed);
          setSavedConfig(parsed);
        }
      } catch {
        // use defaults
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const isDirty = JSON.stringify(config) !== JSON.stringify(savedConfig);

  const addRule = useCallback((rule: Omit<RoutingRule, "id">) => {
    setConfig((prev) => ({
      ...prev,
      rules: [...prev.rules, { ...rule, id: crypto.randomUUID() }],
    }));
  }, []);

  const removeRule = useCallback((id: string) => {
    setConfig((prev) => ({
      ...prev,
      rules: prev.rules.filter((r) => r.id !== id),
    }));
  }, []);

  const setAutoRetry = useCallback((value: boolean) => {
    setConfig((prev) => ({ ...prev, autoRetry: value }));
  }, []);

  const save = useCallback(async () => {
    await setPreference(ROUTING_RULES_KEY, JSON.stringify(config));
    setSavedConfig(config);
  }, [config]);

  const reset = useCallback(() => {
    setConfig(savedConfig);
  }, [savedConfig]);

  return { config, isLoading, isDirty, addRule, removeRule, setAutoRetry, save, reset };
}
