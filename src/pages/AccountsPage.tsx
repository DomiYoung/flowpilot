import { useState } from "react";
import {
  Eye,
  EyeOff,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Share2,
  Shield,
  Trash2,
  Wifi,
  WifiOff,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AccountForm } from "@/components/accounts/AccountForm";
import { ShareAccountDialog } from "@/components/accounts/ShareAccountDialog";
import { useAccounts } from "@/hooks/useAccounts";
import { useAccountTest } from "@/hooks/useAccountTest";
import { getProviderIcon } from "@/lib/provider-icons";
import type { Account } from "@/types/database";

function maskKey(key: string): string {
  if (key.length <= 8) return "****";
  return `${key.slice(0, 3)}****${key.slice(-4)}`;
}

export default function AccountsPage({ embedded }: { embedded?: boolean }): React.ReactElement {
  const { accounts, isLoading, createAccount, updateAccount, deleteAccount, toggleActive } = useAccounts();
  const { states: testStates, test: testAccount } = useAccountTest();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [sharing, setSharing] = useState<Account | null>(null);
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());

  const toggleKeyVisibility = (id: string) => {
    setVisibleKeys((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const testAll = async () => {
    for (const account of accounts.filter((a) => a.is_active === 1)) {
      testAccount(account);
    }
  };

  return (
    <div className="space-y-6">
      {!embedded && (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-semibold">提供商设置</h2>
            <Badge variant="secondary">{accounts.length} 个账号</Badge>
          </div>
          <p className="text-sm text-muted-foreground">管理 API 提供商账号、密钥与连接状态</p>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-2 h-4 w-4" />
                添加提供商
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
              <DialogHeader>
                <DialogTitle>新建账号</DialogTitle>
                <DialogDescription>选择厂商后自动填充配置</DialogDescription>
              </DialogHeader>
              <AccountForm
                onSubmit={async (value) => {
                  await createAccount(value);
                  setCreateOpen(false);
                }}
                onCancel={() => setCreateOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>
      )}
      {embedded && (
        <div className="flex items-center justify-between">
          <Badge variant="secondary">{accounts.length} 个账号</Badge>
          <div className="flex items-center gap-2">
            <Button variant="link" size="sm" className="text-primary" onClick={testAll}>
              测试全部连接
            </Button>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  添加提供商
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                  <DialogTitle>新建账号</DialogTitle>
                  <DialogDescription>选择厂商后自动填充配置</DialogDescription>
                </DialogHeader>
                <AccountForm
                  onSubmit={async (value) => {
                    await createAccount(value);
                    setCreateOpen(false);
                  }}
                  onCancel={() => setCreateOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          加载中...
        </div>
      ) : null}

      {accounts.length === 0 && !isLoading ? (
        <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          还没有账号，点击右上角"添加提供商"开始。
        </div>
      ) : accounts.length > 0 ? (
        <Card>
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h3 className="text-base font-semibold">提供商列表 ({accounts.length})</h3>
            <Button variant="link" size="sm" className="text-primary" onClick={testAll}>
              测试全部连接
            </Button>
          </div>
          <CardContent className="p-0">
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>名称</TableHead>
                  <TableHead>厂商</TableHead>
                  <TableHead>Endpoint</TableHead>
                  <TableHead>API Key</TableHead>
                  <TableHead className="text-center">优先级</TableHead>
                  <TableHead className="text-center">状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((account) => {
                  const testState = testStates.get(account.id);
                  const isTesting = testState?.status === "testing";
                  const keyVisible = visibleKeys.has(account.id);

                  return (
                    <TableRow key={account.id}>
                      <TableCell className="font-medium">{account.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {getProviderIcon(account.provider ?? "custom") ? (
                            <img
                              src={getProviderIcon(account.provider ?? "custom")!}
                              alt={account.provider ?? "custom"}
                              className="h-4 w-4 rounded-sm"
                            />
                          ) : null}
                          <Badge variant="outline">{account.provider ?? "custom"}</Badge>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">
                        {account.base_url}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <code className="font-mono text-xs text-muted-foreground">
                            {keyVisible ? account.api_key : maskKey(account.api_key)}
                          </code>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => toggleKeyVisibility(account.id)}
                          >
                            {keyVisible ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">{account.priority}</TableCell>
                      <TableCell className="text-center">
                        {isTesting ? (
                          <Badge variant="secondary">
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                            测试中
                          </Badge>
                        ) : testState?.status === "success" ? (
                          <Badge variant="default" className="bg-green-600">
                            {testState.result?.latencyMs}ms
                          </Badge>
                        ) : testState?.status === "error" ? (
                          <Badge variant="destructive">失败</Badge>
                        ) : (
                          <Badge variant={account.is_active === 1 ? "secondary" : "outline"}>
                            {account.is_active === 1 ? "启用" : "禁用"}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              disabled={isTesting}
                              onClick={() => testAccount(account)}
                            >
                              <Wifi className="mr-2 h-4 w-4" />
                              测试连接
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setEditing(account)}>
                              <Pencil className="mr-2 h-4 w-4" />
                              编辑
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={async () => toggleActive(account.id, account.is_active !== 1)}
                            >
                              {account.is_active === 1 ? (
                                <>
                                  <WifiOff className="mr-2 h-4 w-4" />
                                  禁用
                                </>
                              ) : (
                                <>
                                  <Wifi className="mr-2 h-4 w-4" />
                                  启用
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => setSharing(account)}>
                              <Share2 className="mr-2 h-4 w-4" />
                              分享到团队
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={async () => deleteAccount(account.id)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              删除
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          </CardContent>
          <div className="flex items-center justify-between border-t px-5 py-3 text-sm text-muted-foreground">
            <span>显示第 1-{accounts.length} 项，共 {accounts.length} 项提供商配置</span>
          </div>
        </Card>
      ) : null}

      {/* Bottom info cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Shield className="h-4 w-4 text-muted-foreground" />
              路由负载均衡
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              请求按优先级分发到多个提供商，自动跳过失败节点。
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Shield className="h-4 w-4 text-muted-foreground" />
              密钥安全
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              API Key 存储在本地 SQLite，不会上传到任何远程服务。
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Shield className="h-4 w-4 text-muted-foreground" />
              Endpoint 规范
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Base URL 应以 https:// 开头，不含 /v1/chat/completions 后缀。
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Edit Dialog */}
      <Dialog open={Boolean(editing)} onOpenChange={(open) => (!open ? setEditing(null) : undefined)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>编辑账号</DialogTitle>
            <DialogDescription>更新账号配置并保存</DialogDescription>
          </DialogHeader>
          {editing ? (
            <AccountForm
              initial={editing}
              onSubmit={async (value) => {
                await updateAccount({ ...value, id: editing.id });
                setEditing(null);
              }}
              onCancel={() => setEditing(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <ShareAccountDialog
        open={Boolean(sharing)}
        onOpenChange={(open) => { if (!open) setSharing(null); }}
        account={sharing}
      />
    </div>
  );
}
