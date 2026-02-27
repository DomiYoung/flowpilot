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
import { useTeamKey } from "@/hooks/useTeamKey";

interface TeamKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function TeamKeyDialog({ open, onOpenChange, onSuccess }: TeamKeyDialogProps): React.ReactElement {
  const { setTeamKey } = useTeamKey();
  const [passphrase, setPassphrase] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = () => {
    if (passphrase.length < 4) {
      setError("口令至少 4 个字符");
      return;
    }
    setTeamKey(passphrase);
    setPassphrase("");
    setError("");
    onOpenChange(false);
    onSuccess?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>输入团队口令</DialogTitle>
          <DialogDescription>
            团队口令用于加解密共享的 API Key，仅存于内存中，关闭应用后自动清除。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Input
            type="password"
            placeholder="团队共享口令"
            value={passphrase}
            onChange={(e) => {
              setPassphrase(e.target.value);
              setError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSubmit();
            }}
          />
          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
          <Button onClick={handleSubmit} disabled={!passphrase}>确认</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
