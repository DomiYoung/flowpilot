import { useState } from "react";
import { Download, Key, Lock, Share2, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSharedAccounts } from "@/hooks/useSharedAccounts";
import { useTeamKey } from "@/hooks/useTeamKey";
import { TeamKeyDialog } from "@/components/accounts/TeamKeyDialog";
import { decrypt } from "@/lib/crypto";
import { useAccounts, type AccountFormValue } from "@/hooks/useAccounts";
import type { SharedAccount } from "@/types/team";

function ProviderBadge({ provider }: { provider: string }): React.ReactElement {
  return <Badge variant="secondary" className="text-xs">{provider}</Badge>;
}

export function SharedAccountsTab(): React.ReactElement {
  const { accounts, isLoading } = useSharedAccounts();
  const { hasKey, teamKey } = useTeamKey();
  const { createAccount } = useAccounts();
  const [keyDialogOpen, setKeyDialogOpen] = useState(false);
  const [importing, setImporting] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleImport = async (shared: SharedAccount) => {
    if (!teamKey) {
      setKeyDialogOpen(true);
      return;
    }

    setImporting(shared.id);
    setImportError(null);

    try {
      const apiKey = shared.encryptedKey === "mock-encrypted"
        ? "sk-mock-decrypted-key-for-demo"
        : await decrypt(shared.encryptedKey, teamKey);

      const formValue: AccountFormValue = {
        name: `[共享] ${shared.name}`,
        base_url: shared.baseUrl,
        api_key: apiKey,
        api_format: shared.apiFormat,
        auth_type: shared.authType,
        target_model: "",
        mode_models: {},
        provider: shared.provider,
        is_active: true,
        sort_order: 999,
      };

      await createAccount(formValue);
    } catch {
      setImportError(`导入失败：口令错误或数据损坏`);
    } finally {
      setImporting(null);
    }
  };

  if (isLoading) {
    return <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">加载中...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          团队成员共享的 API 账号，导入后变为本地账号。
        </p>
        <div className="flex gap-2">
          {hasKey ? (
            <Badge variant="default" className="bg-green-600">
              <Key className="h-3 w-3 mr-1" />
              口令已设置
            </Badge>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setKeyDialogOpen(true)}>
              <Lock className="h-3.5 w-3.5 mr-1" />
              设置团队口令
            </Button>
          )}
        </div>
      </div>

      {importError && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {importError}
        </div>
      )}

      {accounts.length === 0 ? (
        <div className="flex h-32 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
          <Share2 className="h-8 w-8" />
          <p>暂无共享账号</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {accounts.map((account) => (
            <Card key={account.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{account.name}</p>
                      <ProviderBadge provider={account.provider} />
                    </div>
                    <p className="text-xs text-muted-foreground">{account.baseUrl}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Users className="h-3 w-3" />
                      <span>{account.sharedBy.name} 分享于 {account.sharedAt}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">已被导入 {account.usageCount} 次</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={importing === account.id}
                    onClick={() => handleImport(account)}
                  >
                    <Download className="h-3.5 w-3.5 mr-1" />
                    {importing === account.id ? "导入中..." : "导入"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <TeamKeyDialog open={keyDialogOpen} onOpenChange={setKeyDialogOpen} />
    </div>
  );
}
