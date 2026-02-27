import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useTeamKey } from "@/hooks/useTeamKey";
import { useTeamApi } from "@/hooks/useTeamApi";
import { encrypt } from "@/lib/crypto";
import { fetchTeamApi } from "@/lib/api";
import { TeamKeyDialog } from "@/components/accounts/TeamKeyDialog";
import type { Account } from "@/types/database";

interface ShareAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: Account | null;
}

export function ShareAccountDialog({ open, onOpenChange, account }: ShareAccountDialogProps): React.ReactElement {
  const { hasKey, teamKey } = useTeamKey();
  const { isMockMode } = useTeamApi();
  const [shareName, setShareName] = useState("");
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [keyDialogOpen, setKeyDialogOpen] = useState(false);

  const handleShare = async () => {
    if (!account || !teamKey) return;

    setSharing(true);
    setError("");
    setSuccess(false);

    try {
      const encryptedKey = await encrypt(account.api_key, teamKey);

      if (isMockMode) {
        // Simulate success in mock mode
        await new Promise((r) => setTimeout(r, 500));
      } else {
        await fetchTeamApi("/api/v1/team/shared-accounts", {
          method: "POST",
          body: {
            name: shareName || account.name,
            provider: account.provider,
            apiFormat: account.api_format,
            authType: account.auth_type,
            baseUrl: account.base_url,
            encryptedKey,
          },
        });
      }

      setSuccess(true);
      setTimeout(() => {
        onOpenChange(false);
        setSuccess(false);
        setShareName("");
      }, 1500);
    } catch {
      setError("分享失败，请检查网络连接");
    } finally {
      setSharing(false);
    }
  };

  if (!account) return <></>;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>分享账号到团队</DialogTitle>
            <DialogDescription>
              API Key 将使用团队口令加密后上传，其他成员需要相同口令才能解密。
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>原始账号</Label>
              <div className="flex items-center gap-2 rounded-md border p-2 text-sm">
                <span className="font-medium">{account.name}</span>
                <Badge variant="secondary">{account.provider}</Badge>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="share-name">共享名称（可选）</Label>
              <Input
                id="share-name"
                placeholder={account.name}
                value={shareName}
                onChange={(e) => setShareName(e.target.value)}
              />
            </div>

            {!hasKey && (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
                需要先设置团队口令才能分享。
                <Button size="sm" variant="link" className="h-auto p-0 ml-1" onClick={() => setKeyDialogOpen(true)}>
                  设置口令
                </Button>
              </div>
            )}

            {error && (
              <p className="text-xs text-red-500">{error}</p>
            )}

            {success && (
              <p className="text-xs text-green-600">分享成功！</p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
            <Button onClick={handleShare} disabled={!hasKey || sharing}>
              {sharing ? "加密上传中..." : "分享"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TeamKeyDialog open={keyDialogOpen} onOpenChange={setKeyDialogOpen} />
    </>
  );
}
