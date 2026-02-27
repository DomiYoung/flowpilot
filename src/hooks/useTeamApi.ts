import { useQuery } from "@tanstack/react-query";
import { getTeamApiConfig, type TeamApiConfig } from "@/lib/api";

const EMPTY_CONFIG: TeamApiConfig = {
  baseUrl: "",
  enabled: false,
  deviceId: "unknown",
  userName: "Unknown",
};

export function useTeamApi(): {
  config: TeamApiConfig;
  isLoading: boolean;
  isMockMode: boolean;
} {
  const q = useQuery({
    queryKey: ["local", "team-api-config"],
    queryFn: getTeamApiConfig,
  });

  const config = q.data ?? EMPTY_CONFIG;

  return {
    config,
    isLoading: q.isLoading,
    isMockMode: !config.enabled || !config.baseUrl,
  };
}
