import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPreference, setPreference } from "@/lib/db";

const PLANNING_MODE_KEY = "planning_mode";
const PLANNING_QUERY_KEY = ["local", "planning-mode"] as const;

async function fetchPlanningMode(): Promise<boolean> {
  const pref = await getPreference(PLANNING_MODE_KEY);
  return pref?.value === "true";
}

export function usePlanningMode(): {
  planningMode: boolean;
  isLoading: boolean;
  setPlanningMode: (enabled: boolean) => Promise<void>;
  togglePlanningMode: () => Promise<void>;
} {
  const queryClient = useQueryClient();

  const modeQuery = useQuery({
    queryKey: PLANNING_QUERY_KEY,
    queryFn: fetchPlanningMode,
  });

  const setModeMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      await setPreference(PLANNING_MODE_KEY, enabled ? "true" : "false");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: PLANNING_QUERY_KEY });
    },
  });

  const planningMode = modeQuery.data ?? false;

  return {
    planningMode,
    isLoading: modeQuery.isLoading || setModeMutation.isPending,
    setPlanningMode: async (enabled: boolean) => {
      await setModeMutation.mutateAsync(enabled);
    },
    togglePlanningMode: async () => {
      await setModeMutation.mutateAsync(!planningMode);
    },
  };
}
