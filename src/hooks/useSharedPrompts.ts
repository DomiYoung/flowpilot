import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { execute, query } from "@/lib/db";
import type { Prompt } from "@/types/database";

const SHARED_PROMPTS_QUERY_KEY = ["local", "shared-prompts"] as const;

export interface PromptDraft {
  title: string;
  content: string;
  tags: string;
}

async function fetchPrompts(): Promise<Prompt[]> {
  return query<Prompt>(
    `SELECT id, title, content, tags, created_at, updated_at
     FROM prompts
     ORDER BY updated_at DESC, created_at DESC`,
  );
}

export function useSharedPrompts(): {
  prompts: Prompt[];
  isLoading: boolean;
  createPrompt: (draft: PromptDraft) => Promise<void>;
  deletePrompt: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
} {
  const queryClient = useQueryClient();

  const promptsQuery = useQuery({
    queryKey: SHARED_PROMPTS_QUERY_KEY,
    queryFn: fetchPrompts,
  });

  const createMutation = useMutation({
    mutationFn: async (draft: PromptDraft) => {
      const title = draft.title.trim();
      const content = draft.content.trim();
      const tags = draft.tags.trim();

      if (!title || !content) {
        throw new Error("标题和内容不能为空");
      }

      await execute(
        `INSERT INTO prompts (id, title, content, tags, created_at, updated_at)
         VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))`,
        [crypto.randomUUID(), title, content, tags || null],
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SHARED_PROMPTS_QUERY_KEY });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await execute("DELETE FROM prompts WHERE id = ?", [id]);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SHARED_PROMPTS_QUERY_KEY });
    },
  });

  return {
    prompts: promptsQuery.data ?? [],
    isLoading:
      promptsQuery.isLoading ||
      createMutation.isPending ||
      deleteMutation.isPending,
    createPrompt: async (draft: PromptDraft) => {
      await createMutation.mutateAsync(draft);
    },
    deletePrompt: async (id: string) => {
      await deleteMutation.mutateAsync(id);
    },
    refresh: async () => {
      await queryClient.invalidateQueries({ queryKey: SHARED_PROMPTS_QUERY_KEY });
    },
  };
}
