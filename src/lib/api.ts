import { getPreference } from "@/lib/db";

export interface TeamApiConfig {
  baseUrl: string;
  enabled: boolean;
  deviceId: string;
  userName: string;
}

export class TeamApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: unknown,
  ) {
    super(message);
    this.name = "TeamApiError";
  }
}

const DEFAULT_TIMEOUT = 10_000;

export async function getTeamApiConfig(): Promise<TeamApiConfig> {
  const [urlPref, enabledPref, devicePref, userPref] = await Promise.all([
    getPreference("team_api_url"),
    getPreference("team_api_enabled"),
    getPreference("device_id"),
    getPreference("user_name"),
  ]);

  return {
    baseUrl: urlPref?.value ?? "",
    enabled: enabledPref?.value === "true",
    deviceId: devicePref?.value ?? "unknown",
    userName: userPref?.value ?? "Unknown",
  };
}

export async function fetchTeamApi<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    timeout?: number;
  } = {},
): Promise<T> {
  const config = await getTeamApiConfig();

  if (!config.enabled || !config.baseUrl) {
    throw new TeamApiError("Team API is not configured", 0);
  }

  const url = `${config.baseUrl.replace(/\/+$/, "")}${path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeout ?? DEFAULT_TIMEOUT);

  try {
    const res = await fetch(url, {
      method: options.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Device-Id": config.deviceId,
        "X-User-Name": config.userName,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    if (!res.ok) {
      const body = await res.text().catch(() => null);
      throw new TeamApiError(`API error: ${res.status}`, res.status, body);
    }

    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof TeamApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new TeamApiError("Request timeout", 0);
    }
    throw new TeamApiError(
      err instanceof Error ? err.message : "Network error",
      0,
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function testTeamApiConnection(baseUrl: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/api/v1/health`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return res.ok;
  } catch {
    return false;
  }
}
