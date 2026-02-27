import { useCallback, useState } from "react";
import { Share2 } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { getPreference, setPreference } from "@/lib/db";
import type { Prompt } from "@/types/database";

interface ShareRecord {
  promptId: string;
  promptTitle: string;
  teamName: string;
  hideDetails: boolean;
  sharedAt: string;
}

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prompt: Prompt | null;
}

export function ShareDialog({ open, onOpenChange, prompt }: ShareDialogProps): React.ReactElement {
  const [teamName, setTeamName] = useState("FlowPilot Team");
  const [hideDetails, setHideDetails] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = useCallback(async () => {
    if (!prompt) return;

    setSubmitting(true);
    try {
      const existing = await getPreference("shared_items");
      const records: ShareRecord[] = existing ? JSON.parse(existing.value) : [];

      const newRecord: ShareRecord = {
        promptId: prompt.id,
        promptTitle: prompt.title,
        teamName: teamName.trim() || "FlowPilot Team",
        hideDetails,
        sharedAt: new Date().toISOString(),
      };

      await setPreference("shared_items", JSON.stringify([...records, newRecord]));

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onOpenChange(false);
        setTeamName("FlowPilot Team");
        setHideDetails(false);
      }, 1200);
    } catch (error) {
      console.error("Share failed:", error);
    } finally {
      setSubmitting(false);
    }
  }, [prompt, teamName, hideDetails, onOpenChange]);

  if (!prompt) return <></>;

  const truncatedContent =
    prompt.content.length > 120 ? `${prompt.content.slice(0, 120)}...` : prompt.content;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-4 w-4" />
            分享到团队
          </DialogTitle>
          <DialogDescription>将提示词分享给团队成员使用</DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
              <Share2 className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium">分享成功</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <p className="text-sm font-medium">{prompt.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{truncatedContent}</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="share-team-name" className="text-sm font-medium">
                团队名称
              </label>
              <Input
                id="share-team-name"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="FlowPilot Team"
              />
            </div>

            <div className="flex items-center justify-between">
              <label htmlFor="share-hide-details" className="text-sm">
                隐藏详细请求记录
              </label>
              <Switch
                id="share-hide-details"
                checked={hideDetails}
                onCheckedChange={setHideDetails}
              />
            </div>
          </div>
        )}

        {!success && (
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              取消
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? "分享中..." : "发布分享"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
