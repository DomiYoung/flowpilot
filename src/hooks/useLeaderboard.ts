import { useQuery } from "@tanstack/react-query";
import { getMockLeaderboard } from "@/lib/mock-team-data";
import { fetchTeamApi } from "@/lib/api";
import { useTeamApi } from "@/hooks/useTeamApi";
import type { LeaderboardEntry, LeaderboardRange } from "@/types/team";

export function useLeaderboard(range: LeaderboardRange): {
  entries: LeaderboardEntry[];
  isLoading: boolean;
} {
  const { isMockMode } = useTeamApi();

  const q = useQuery({
    queryKey: ["team", "leaderboard", range],
    queryFn: () =>
      isMockMode
        ? getMockLeaderboard(range)
        : fetchTeamApi<LeaderboardEntry[]>(`/api/v1/team/leaderboard?range=${range}`),
    staleTime: 2 * 60 * 1000,
  });

  return {
    entries: q.data ?? [],
    isLoading: q.isLoading,
  };
}
