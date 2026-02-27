import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMockActivityFeed } from "@/lib/mock-team-data";
import { fetchTeamApi } from "@/lib/api";
import { useTeamApi } from "@/hooks/useTeamApi";
import type { ActivityItem } from "@/types/team";

const ACTIVITY_KEY = ["team", "activity"] as const;

export function useActivityFeed(): {
  items: ActivityItem[];
  isLoading: boolean;
  postActivity: (content: string) => Promise<void>;
  isPosting: boolean;
} {
  const { isMockMode } = useTeamApi();
  const queryClient = useQueryClient();

  const q = useQuery({
    queryKey: ACTIVITY_KEY,
    queryFn: () =>
      isMockMode
        ? getMockActivityFeed()
        : fetchTeamApi<ActivityItem[]>("/api/v1/team/activity"),
    staleTime: 2 * 60 * 1000,
  });

  const postMutation = useMutation({
    mutationFn: async (content: string) => {
      if (isMockMode) {
        // In mock mode, just simulate success
        await new Promise((r) => setTimeout(r, 300));
        return;
      }
      await fetchTeamApi("/api/v1/team/activity", {
        method: "POST",
        body: { content, type: "discussion" },
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ACTIVITY_KEY });
    },
  });

  return {
    items: q.data ?? [],
    isLoading: q.isLoading,
    postActivity: async (content: string) => {
      await postMutation.mutateAsync(content);
    },
    isPosting: postMutation.isPending,
  };
}
