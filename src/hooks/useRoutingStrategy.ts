import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPreference, setPreference } from "@/lib/db";

export type RoutingStrategy = "fill-first" | "round-robin";

const ROUTING_STRATEGY_KEY = "routing_strategy";
const ROUTING_STRATEGY_QUERY_KEY = ["local", "routing-strategy"] as const;

async function fetchRoutingStrategy(): Promise<RoutingStrategy> {
  const pref = await getPreference(ROUTING_STRATEGY_KEY);
  return pref?.value === "round-robin" ? "round-robin" : "fill-first";
}

export function useRoutingStrategy(): {
  strategy: RoutingStrategy;
  isLoading: boolean;
  setStrategy: (strategy: RoutingStrategy) => Promise<void>;
} {
  const queryClient = useQueryClient();

  const strategyQuery = useQuery({
    queryKey: ROUTING_STRATEGY_QUERY_KEY,
    queryFn: fetchRoutingStrategy,
  });

  const setStrategyMutation = useMutation({
    mutationFn: async (strategy: RoutingStrategy) => {
      await setPreference(ROUTING_STRATEGY_KEY, strategy);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ROUTING_STRATEGY_QUERY_KEY });
    },
  });

  return {
    strategy: strategyQuery.data ?? "fill-first",
    isLoading: strategyQuery.isLoading || setStrategyMutation.isPending,
    setStrategy: async (strategy: RoutingStrategy) => {
      await setStrategyMutation.mutateAsync(strategy);
    },
  };
}
