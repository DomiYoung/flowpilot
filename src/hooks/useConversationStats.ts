import { useQuery } from "@tanstack/react-query";
import { scanAllConversations } from "@/lib/scan-conversations";
import type { ConversationScanResult } from "@/lib/scan-conversations";

export function useConversationStats() {
  const query = useQuery({
    queryKey: ["conversations", "scan"],
    queryFn: scanAllConversations,
    staleTime: 10 * 60 * 1000,
    enabled: false,
  });

  const data = query.data;

  return {
    result: data ?? null,
    apps: data?.apps ?? [],
    totals: data?.totals ?? null,
    isLoading: query.isFetching,
    isScanned: query.isFetched,
    error: query.error,
    scan: () => query.refetch(),
  };
}

export type { ConversationScanResult };
