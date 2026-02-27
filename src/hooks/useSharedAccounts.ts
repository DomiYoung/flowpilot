import { useQuery } from "@tanstack/react-query";
import { fetchTeamApi } from "@/lib/api";
import { useTeamApi } from "@/hooks/useTeamApi";
import type { SharedAccount } from "@/types/team";

const MOCK_SHARED: SharedAccount[] = [
  {
    id: "sa1",
    name: "团队 Claude Opus",
    provider: "anthropic",
    apiFormat: "anthropic",
    authType: "api-key",
    baseUrl: "https://api.anthropic.com",
    encryptedKey: "mock-encrypted",
    sharedBy: { id: "m2", name: "李薇", role: "Tech Lead", joinedAt: "2023-11-15" },
    sharedAt: "2026-02-10",
    usageCount: 45,
  },
  {
    id: "sa2",
    name: "团队 GPT-4o",
    provider: "openai",
    apiFormat: "openai",
    authType: "bearer",
    baseUrl: "https://api.openai.com/v1",
    encryptedKey: "mock-encrypted",
    sharedBy: { id: "m6", name: "刘洋", role: "Staff Engineer", joinedAt: "2023-06-01" },
    sharedAt: "2026-02-12",
    usageCount: 32,
  },
  {
    id: "sa3",
    name: "团队 DeepSeek",
    provider: "deepseek",
    apiFormat: "openai",
    authType: "bearer",
    baseUrl: "https://api.deepseek.com/v1",
    encryptedKey: "mock-encrypted",
    sharedBy: { id: "m1", name: "张明", role: "Senior Engineer", joinedAt: "2024-03-01" },
    sharedAt: "2026-02-14",
    usageCount: 18,
  },
];

export function useSharedAccounts(): {
  accounts: SharedAccount[];
  isLoading: boolean;
} {
  const { isMockMode } = useTeamApi();

  const q = useQuery({
    queryKey: ["team", "shared-accounts"],
    queryFn: () =>
      isMockMode
        ? MOCK_SHARED
        : fetchTeamApi<SharedAccount[]>("/api/v1/team/shared-accounts"),
    staleTime: 2 * 60 * 1000,
  });

  return {
    accounts: q.data ?? [],
    isLoading: q.isLoading,
  };
}
