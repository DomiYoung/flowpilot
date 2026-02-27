import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { execute, query, setPreference } from "@/lib/db";
import type { ConfigBackup, Preference } from "@/types/database";

const PREFERENCES_QUERY_KEY = ["local", "config-center", "preferences"] as const;
const BACKUPS_QUERY_KEY = ["local", "config-center", "backups"] as const;

interface SnapshotPreference {
  key: string;
  value: string;
}

interface ConfigSnapshot {
  version: number;
  exportedAt: string;
  preferences: SnapshotPreference[];
}

async function fetchPreferences(): Promise<Preference[]> {
  return query<Preference>(
    "SELECT key, value, updated_at FROM preferences ORDER BY key ASC",
  );
}

async function fetchBackups(): Promise<ConfigBackup[]> {
  return query<ConfigBackup>(
    `SELECT id, config_type, content, sha256, created_at
     FROM config_backups
     ORDER BY id DESC
     LIMIT 20`,
  );
}

function parseSnapshot(content: string): SnapshotPreference[] {
  const parsed = JSON.parse(content) as Partial<ConfigSnapshot>;

  if (!Array.isArray(parsed.preferences)) {
    throw new Error("备份内容格式错误");
  }

  return parsed.preferences.filter(
    (item): item is SnapshotPreference =>
      typeof item?.key === "string" && typeof item?.value === "string",
  );
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function useConfigCenter(): {
  preferences: Preference[];
  backups: ConfigBackup[];
  isLoading: boolean;
  savePreference: (key: string, value: string) => Promise<void>;
  createBackup: () => Promise<void>;
  restoreBackup: (backupId: number) => Promise<void>;
  refresh: () => Promise<void>;
} {
  const queryClient = useQueryClient();

  const preferencesQuery = useQuery({
    queryKey: PREFERENCES_QUERY_KEY,
    queryFn: fetchPreferences,
  });

  const backupsQuery = useQuery({
    queryKey: BACKUPS_QUERY_KEY,
    queryFn: fetchBackups,
  });

  const savePreferenceMutation = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      const trimmedKey = key.trim();
      if (!trimmedKey) {
        throw new Error("配置 key 不能为空");
      }

      await setPreference(trimmedKey, value);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: PREFERENCES_QUERY_KEY });
    },
  });

  const createBackupMutation = useMutation({
    mutationFn: async () => {
      const preferences = await fetchPreferences();
      const snapshot: ConfigSnapshot = {
        version: 1,
        exportedAt: new Date().toISOString(),
        preferences: preferences.map((item) => ({ key: item.key, value: item.value })),
      };

      const content = JSON.stringify(snapshot, null, 2);
      const hash = await sha256Hex(content);

      await execute(
        `INSERT INTO config_backups (config_type, content, sha256, created_at)
         VALUES (?, ?, ?, datetime('now'))`,
        ["preferences", content, hash],
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: BACKUPS_QUERY_KEY });
    },
  });

  const restoreBackupMutation = useMutation({
    mutationFn: async (backupId: number) => {
      const rows = await query<ConfigBackup>(
        `SELECT id, config_type, content, sha256, created_at
         FROM config_backups
         WHERE id = ?
         LIMIT 1`,
        [backupId],
      );
      const target = rows[0];

      if (!target) {
        throw new Error("备份不存在");
      }

      const computedHash = await sha256Hex(target.content);
      if (computedHash !== target.sha256) {
        throw new Error("备份校验失败");
      }

      const preferences = parseSnapshot(target.content);
      await Promise.all(
        preferences.map((item) => setPreference(item.key, item.value)),
      );
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PREFERENCES_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: BACKUPS_QUERY_KEY }),
      ]);
    },
  });

  return {
    preferences: preferencesQuery.data ?? [],
    backups: backupsQuery.data ?? [],
    isLoading:
      preferencesQuery.isLoading ||
      backupsQuery.isLoading ||
      savePreferenceMutation.isPending ||
      createBackupMutation.isPending ||
      restoreBackupMutation.isPending,
    savePreference: async (key: string, value: string) => {
      await savePreferenceMutation.mutateAsync({ key, value });
    },
    createBackup: async () => {
      await createBackupMutation.mutateAsync();
    },
    restoreBackup: async (backupId: number) => {
      await restoreBackupMutation.mutateAsync(backupId);
    },
    refresh: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PREFERENCES_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: BACKUPS_QUERY_KEY }),
      ]);
    },
  };
}
