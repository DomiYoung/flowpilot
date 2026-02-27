import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { execute, query } from "@/lib/db";
import type { Account, AccountModelConfig, ApiFormat, AuthType } from "@/types/database";

const ACCOUNTS_QUERY_KEY = ["local", "accounts"] as const;

export interface AccountFormValue {
  id?: string;
  name: string;
  base_url: string;
  api_key: string;
  api_format: ApiFormat;
  auth_type: AuthType;
  target_model: string;
  mode_models: AccountModelConfig;
  provider: string;
  is_active: boolean;
  sort_order: number;
}

async function fetchAccounts(): Promise<Account[]> {
  return query<Account>(
    `SELECT
      id,
      name,
      base_url,
      api_key,
      api_format,
      auth_type,
      target_model,
      mode_models,
      provider,
      is_active,
      sort_order,
      created_at,
      updated_at
     FROM accounts
     ORDER BY sort_order ASC, created_at DESC`,
  );
}

function toRow(input: AccountFormValue): Omit<Account, "created_at" | "updated_at"> {
  return {
    id: input.id ?? crypto.randomUUID(),
    name: input.name,
    base_url: input.base_url,
    api_key: input.api_key,
    api_format: input.api_format,
    auth_type: input.auth_type,
    target_model: input.target_model || null,
    mode_models: JSON.stringify(input.mode_models),
    provider: input.provider || null,
    is_active: input.is_active ? 1 : 0,
    sort_order: input.sort_order,
    tags: "[]",
    failure_count: 0,
    priority: 100,
  };
}

export function useAccounts(): {
  accounts: Account[];
  isLoading: boolean;
  createAccount: (input: AccountFormValue) => Promise<void>;
  updateAccount: (input: AccountFormValue & { id: string }) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  toggleActive: (id: string, enabled: boolean) => Promise<void>;
} {
  const queryClient = useQueryClient();

  const accountsQuery = useQuery({
    queryKey: ACCOUNTS_QUERY_KEY,
    queryFn: fetchAccounts,
  });

  const createMutation = useMutation({
    mutationFn: async (input: AccountFormValue) => {
      const row = toRow(input);
      await execute(
        `INSERT INTO accounts (
          id, name, base_url, api_key, api_format, auth_type,
          target_model, mode_models, provider, is_active, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
        [
          row.id,
          row.name,
          row.base_url,
          row.api_key,
          row.api_format,
          row.auth_type,
          row.target_model,
          row.mode_models,
          row.provider,
          row.is_active,
          row.sort_order,
        ],
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (input: AccountFormValue & { id: string }) => {
      const row = toRow(input);
      await execute(
        `UPDATE accounts
         SET name = ?,
             base_url = ?,
             api_key = ?,
             api_format = ?,
             auth_type = ?,
             target_model = ?,
             mode_models = ?,
             provider = ?,
             is_active = ?,
             sort_order = ?,
             updated_at = datetime('now')
         WHERE id = ?`,
        [
          row.name,
          row.base_url,
          row.api_key,
          row.api_format,
          row.auth_type,
          row.target_model,
          row.mode_models,
          row.provider,
          row.is_active,
          row.sort_order,
          row.id,
        ],
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await execute("DELETE FROM accounts WHERE id = ?", [id]);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      await execute("UPDATE accounts SET is_active = ?, updated_at = datetime('now') WHERE id = ?", [
        enabled ? 1 : 0,
        id,
      ]);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
    },
  });

  return {
    accounts: accountsQuery.data ?? [],
    isLoading:
      accountsQuery.isLoading ||
      createMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending ||
      toggleMutation.isPending,
    createAccount: async (input: AccountFormValue) => {
      await createMutation.mutateAsync(input);
    },
    updateAccount: async (input: AccountFormValue & { id: string }) => {
      await updateMutation.mutateAsync(input);
    },
    deleteAccount: async (id: string) => {
      await deleteMutation.mutateAsync(id);
    },
    toggleActive: async (id: string, enabled: boolean) => {
      await toggleMutation.mutateAsync({ id, enabled });
    },
  };
}
