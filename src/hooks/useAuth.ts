import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { execute, getPreference, runMigrations, setPreference } from "@/lib/db";
import { getDeviceId } from "@/lib/device-id";

const AUTH_QUERY_KEY = ["local", "auth"] as const;

export interface AuthState {
  userName: string | null;
  deviceId: string;
  isLoggedIn: boolean;
}

async function fetchAuthState(): Promise<AuthState> {
  await runMigrations();

  const [userNamePref, deviceIdPref] = await Promise.all([
    getPreference("user_name"),
    getPreference("device_id"),
  ]);

  const localDeviceId = getDeviceId();
  const deviceId = deviceIdPref?.value ?? localDeviceId;

  if (!deviceIdPref) {
    await setPreference("device_id", deviceId);
  }

  const userName = userNamePref?.value ?? null;

  return {
    userName,
    deviceId,
    isLoggedIn: Boolean(userName),
  };
}

export function useAuth(): {
  isLoading: boolean;
  userName: string | null;
  deviceId: string | null;
  isLoggedIn: boolean;
  login: (name: string) => Promise<void>;
  logout: () => Promise<void>;
} {
  const queryClient = useQueryClient();

  const authQuery = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: fetchAuthState,
  });

  const loginMutation = useMutation({
    mutationFn: async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) {
        throw new Error("用户名不能为空");
      }

      const deviceId = authQuery.data?.deviceId ?? getDeviceId();
      await setPreference("user_name", trimmed);
      await setPreference("device_id", deviceId);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await execute("DELETE FROM preferences WHERE key = ?", ["user_name"]);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    },
  });

  return {
    isLoading: authQuery.isLoading || loginMutation.isPending || logoutMutation.isPending,
    userName: authQuery.data?.userName ?? null,
    deviceId: authQuery.data?.deviceId ?? null,
    isLoggedIn: authQuery.data?.isLoggedIn ?? false,
    login: async (name: string) => {
      await loginMutation.mutateAsync(name);
    },
    logout: async () => {
      await logoutMutation.mutateAsync();
    },
  };
}
