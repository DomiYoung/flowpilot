import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";

export interface ProxyStatus {
  running: boolean;
  port: number;
  mode: string;
  message: string;
}

const PROXY_STATUS_QUERY_KEY = ["local", "proxy-status"] as const;

async function fetchProxyStatus(): Promise<ProxyStatus> {
  return invoke<ProxyStatus>("get_proxy_status");
}

export function useProxy(): {
  status: ProxyStatus | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
  start: () => Promise<void>;
  stop: () => Promise<void>;
} {
  const queryClient = useQueryClient();

  const statusQuery = useQuery({
    queryKey: PROXY_STATUS_QUERY_KEY,
    queryFn: fetchProxyStatus,
  });

  const startMutation = useMutation({
    mutationFn: async () => {
      await invoke<ProxyStatus>("start_proxy");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: PROXY_STATUS_QUERY_KEY });
    },
  });

  const stopMutation = useMutation({
    mutationFn: async () => {
      await invoke<ProxyStatus>("stop_proxy");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: PROXY_STATUS_QUERY_KEY });
    },
  });

  return {
    status: statusQuery.data ?? null,
    isLoading: statusQuery.isLoading || startMutation.isPending || stopMutation.isPending,
    refresh: async () => {
      await queryClient.invalidateQueries({ queryKey: PROXY_STATUS_QUERY_KEY });
    },
    start: async () => {
      await startMutation.mutateAsync();
    },
    stop: async () => {
      await stopMutation.mutateAsync();
    },
  };
}
