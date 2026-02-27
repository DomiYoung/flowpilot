import { useQuery } from "@tanstack/react-query";
import { getMockAchievements, getMockBadgesByCategory } from "@/lib/mock-team-data";
import { fetchTeamApi } from "@/lib/api";
import { useTeamApi } from "@/hooks/useTeamApi";
import type { Achievement, BadgeCategory, HonorBadge } from "@/types/team";

export function useHonorWall(): {
  achievements: Achievement[];
  badgesByCategory: Record<BadgeCategory, HonorBadge[]>;
  isLoading: boolean;
} {
  const { isMockMode } = useTeamApi();

  const achievementsQuery = useQuery({
    queryKey: ["team", "honor", "achievements"],
    queryFn: () =>
      isMockMode
        ? getMockAchievements()
        : fetchTeamApi<Achievement[]>("/api/v1/team/achievements"),
    staleTime: 2 * 60 * 1000,
  });

  const badgesQuery = useQuery({
    queryKey: ["team", "honor", "badges"],
    queryFn: () =>
      isMockMode
        ? getMockBadgesByCategory()
        : fetchTeamApi<Record<BadgeCategory, HonorBadge[]>>("/api/v1/team/badges"),
    staleTime: 2 * 60 * 1000,
  });

  return {
    achievements: achievementsQuery.data ?? [],
    badgesByCategory: badgesQuery.data ?? { efficiency: [], quality: [], collaboration: [], innovation: [], milestone: [] },
    isLoading: achievementsQuery.isLoading || badgesQuery.isLoading,
  };
}
