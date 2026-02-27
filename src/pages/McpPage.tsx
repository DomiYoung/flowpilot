import { useState } from "react";
import {
  Info,
  Loader2,
  Plus,
  Terminal,
  Trash2,
  Wifi,
  Wrench,
  FolderOpen,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useMcpServers } from "@/hooks/useMcpServers";
import type { McpServer } from "@/hooks/useMcpServers";

function AddServerForm({ onSubmit, onCancel }: {
  onSubmit: (server: Omit<McpServer, "id">) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [transport, setTransport] = useState<"stdio" | "sse">("stdio");
  const [command, setCommand] = useState("");
  const [args, setArgs] = useState("");
  const [env, setEnv] = useState("");

  const handleSubmit = () => {
    if (!name.trim() || !command.trim()) return;
    onSubmit({
      name: name.trim(),
      transport,
      command: command.trim(),
      args: args.trim(),
      env: env.trim(),
      toolsCount: 0,
      resourcesCount: 0,
      enabled: true,
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium">名称</label>
        <Input
          placeholder="My MCP Server"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">传输方式</label>
        <Select value={transport} onValueChange={(v: "stdio" | "sse") => setTransport(v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="stdio">Stdio</SelectItem>
            <SelectItem value="sse">SSE</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">
          {transport === "stdio" ? "命令" : "Endpoint URL"}
        </label>
        <Input
          placeholder={transport === "stdio" ? "npx @modelcontextprotocol/server-xxx" : "https://mcp.example.com/sse"}
          value={command}
          onChange={(e) => setCommand(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">参数 (Args)</label>
        <Input
          placeholder="--verbose --port 3000"
          value={args}
          onChange={(e) => setArgs(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">环境变量 (Env)</label>
        <Input
          placeholder="KEY=value KEY2=value2"
          value={env}
          onChange={(e) => setEnv(e.target.value)}
        />
      </div>
      <div className="flex items-center justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>
          取消
        </Button>
        <Button onClick={handleSubmit} disabled={!name.trim() || !command.trim()}>
          添加
        </Button>
      </div>
    </div>
  );
}

export default function McpPage(): React.ReactElement {
  const { servers, isLoading, addServer, removeServer, toggleEnabled } = useMcpServers();
  const [addOpen, setAddOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-semibold">MCP 服务管理</h2>
            <Badge variant="secondary">{servers.length} 个服务</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            管理 Model Context Protocol 服务连接与工具注册
          </p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              添加 MCP 服务
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>添加 MCP 服务</DialogTitle>
              <DialogDescription>配置新的 MCP 服务连接</DialogDescription>
            </DialogHeader>
            <AddServerForm
              onSubmit={async (server) => {
                await addServer(server);
                setAddOpen(false);
              }}
              onCancel={() => setAddOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          加载中...
        </div>
      ) : servers.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          还没有 MCP 服务，点击"添加 MCP 服务"开始配置。
        </div>
      ) : (
        <div className="grid gap-4">
          {servers.map((server) => (
            <Card key={server.id}>
              <CardContent className="flex items-center justify-between p-5">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{server.name}</span>
                    <Badge variant={server.enabled ? "default" : "secondary"} className={server.enabled ? "bg-green-600" : ""}>
                      {server.enabled ? "已连接" : "已禁用"}
                    </Badge>
                    <Badge variant="outline">
                      {server.transport === "stdio" ? (
                        <><Terminal className="mr-1 h-3 w-3" />Stdio</>
                      ) : (
                        <><Wifi className="mr-1 h-3 w-3" />SSE</>
                      )}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground font-mono">
                    {server.command}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Wrench className="h-3 w-3" />
                      {server.toolsCount} tools
                    </span>
                    <span className="flex items-center gap-1">
                      <FolderOpen className="h-3 w-3" />
                      {server.resourcesCount} resources
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={server.enabled}
                    onCheckedChange={() => toggleEnabled(server.id)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => removeServer(server.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Info className="h-4 w-4 text-muted-foreground" />
            关于 MCP 协议
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            Model Context Protocol (MCP) 是一种开放协议，允许 AI 模型安全地访问外部工具和数据源。
            支持 Stdio（本地进程）和 SSE（远程服务）两种传输方式。
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
