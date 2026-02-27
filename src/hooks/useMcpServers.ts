import { useCallback, useEffect, useState } from "react";
import { getPreference, setPreference } from "@/lib/db";

const MCP_SERVERS_KEY = "mcp_servers";

export interface McpServer {
  id: string;
  name: string;
  transport: "stdio" | "sse";
  command: string;
  args: string;
  env: string;
  toolsCount: number;
  resourcesCount: number;
  enabled: boolean;
}

const DEFAULT_SERVERS: McpServer[] = [
  {
    id: "default-fs",
    name: "Local File System",
    transport: "stdio",
    command: "npx @modelcontextprotocol/server-everything",
    args: "",
    env: "",
    toolsCount: 8,
    resourcesCount: 2,
    enabled: true,
  },
  {
    id: "default-slack",
    name: "Slack Integration",
    transport: "sse",
    command: "https://mcp.flowpilot.ai/slack",
    args: "",
    env: "",
    toolsCount: 15,
    resourcesCount: 0,
    enabled: true,
  },
  {
    id: "default-memory",
    name: "Memory Server",
    transport: "stdio",
    command: "mcp-server-memory",
    args: "",
    env: "",
    toolsCount: 4,
    resourcesCount: 1,
    enabled: false,
  },
];

export function useMcpServers(): {
  servers: McpServer[];
  isLoading: boolean;
  addServer: (server: Omit<McpServer, "id">) => Promise<void>;
  updateServer: (server: McpServer) => Promise<void>;
  removeServer: (id: string) => Promise<void>;
  toggleEnabled: (id: string) => Promise<void>;
} {
  const [servers, setServers] = useState<McpServer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const pref = await getPreference(MCP_SERVERS_KEY);
        if (!cancelled) {
          if (pref) {
            setServers(JSON.parse(pref.value) as McpServer[]);
          } else {
            setServers(DEFAULT_SERVERS);
            await setPreference(MCP_SERVERS_KEY, JSON.stringify(DEFAULT_SERVERS));
          }
        }
      } catch {
        if (!cancelled) setServers(DEFAULT_SERVERS);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const persist = useCallback(async (next: McpServer[]) => {
    setServers(next);
    await setPreference(MCP_SERVERS_KEY, JSON.stringify(next));
  }, []);

  const addServer = useCallback(async (server: Omit<McpServer, "id">) => {
    const newServer: McpServer = { ...server, id: crypto.randomUUID() };
    await persist([...servers, newServer]);
  }, [servers, persist]);

  const updateServer = useCallback(async (server: McpServer) => {
    await persist(servers.map((s) => (s.id === server.id ? server : s)));
  }, [servers, persist]);

  const removeServer = useCallback(async (id: string) => {
    await persist(servers.filter((s) => s.id !== id));
  }, [servers, persist]);

  const toggleEnabled = useCallback(async (id: string) => {
    await persist(
      servers.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    );
  }, [servers, persist]);

  return { servers, isLoading, addServer, updateServer, removeServer, toggleEnabled };
}
