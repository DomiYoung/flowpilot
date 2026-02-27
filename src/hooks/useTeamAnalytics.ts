import { useQuery } from "@tanstack/react-query";
import { getMockTeamAnalytics } from "@/lib/mock-team-data";
import { fetchTeamApi } from "@/lib/api";
import { useTeamApi } from "@/hooks/useTeamApi";
import type { TeamAnalyticsData } from "@/types/team";

const EMPTY: TeamAnalyticsData = {
  kpis: [],
  dailyUsage: [],
  skillCoverage: [],
  frequentPrompts: [],
};

export function useTeamAnalytics(days: number): {
  data: TeamAnalyticsData;
  isLoading: boolean;
} {
  const { isMockMode } = useTeamApi();

  const q = useQuery({
    queryKey: ["team", "analytics", days],
    queryFn: () =>
      isMockMode
        ? getMockTeamAnalytics(days)
        : fetchTeamApi<TeamAnalyticsData>(`/api/v1/team/analytics?days=${days}`),
    staleTime: 2 * 60 * 1000,
  });

  return {
    data: q.data ?? EMPTY,
    isLoading: q.isLoading,
  };
}
