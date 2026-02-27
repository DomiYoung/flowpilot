import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { getProviderName } from "@/lib/providers";
import type { Account } from "@/types/database";

interface AccountCardProps {
  account: Account;
  onEdit: (account: Account) => void;
  onDelete: (id: string) => Promise<void>;
  onToggleActive: (id: string, enabled: boolean) => Promise<void>;
  extraActions?: React.ReactNode;
}

export function AccountCard({ account, onEdit, onDelete, onToggleActive, extraActions }: AccountCardProps): React.ReactElement {
  const providerLabel = getProviderName(account.provider);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">{account.name}</CardTitle>
            <CardDescription className="mt-1 break-all">{account.base_url}</CardDescription>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant="outline">{providerLabel}</Badge>
            <Badge variant={account.is_active === 1 ? "default" : "secondary"}>
              {account.is_active === 1 ? "Active" : "Inactive"}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">API Format</span>
          <span>{account.api_format}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Auth Type</span>
          <span>{account.auth_type}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Target Model</span>
          <span>{account.target_model ?? "-"}</span>
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Enabled</span>
          <Switch
            checked={account.is_active === 1}
            onCheckedChange={async (checked) => {
              await onToggleActive(account.id, checked);
            }}
          />
        </div>

        <div className="flex gap-2">
          {extraActions}
          <Button variant="outline" size="sm" onClick={() => onEdit(account)}>
            编辑
          </Button>
          <Button variant="destructive" size="sm" onClick={async () => onDelete(account.id)}>
            删除
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
