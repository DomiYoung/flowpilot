import { useState } from "react";
import { Heart, MessageCircle, Milestone, Award, Share2, Lightbulb, MessageSquare, Send } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useActivityFeed } from "@/hooks/useActivityFeed";
import { TeamApiStatus } from "@/components/team/TeamApiStatus";
import type { ActivityType } from "@/types/team";

const TYPE_META: Record<ActivityType, { label: string; icon: React.ReactNode; color: string }> = {
  milestone: { label: "里程碑", icon: <Milestone className="h-3.5 w-3.5" />, color: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300" },
  achievement: { label: "成就", icon: <Award className="h-3.5 w-3.5" />, color: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300" },
  share: { label: "分享", icon: <Share2 className="h-3.5 w-3.5" />, color: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300" },
  tip: { label: "技巧", icon: <Lightbulb className="h-3.5 w-3.5" />, color: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300" },
  discussion: { label: "讨论", icon: <MessageSquare className="h-3.5 w-3.5" />, color: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffH = Math.floor(diffMs / 3_600_000);
  if (diffH < 1) return "刚刚";
  if (diffH < 24) return `${diffH} 小时前`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 7) return `${diffD} 天前`;
  return d.toLocaleDateString("zh-CN");
}

export default function ActivityFeedPage(): React.ReactElement {
  const { items, isLoading, postActivity, isPosting } = useActivityFeed();
  const [postContent, setPostContent] = useState("");

  const handlePost = async () => {
    if (!postContent.trim()) return;
    await postActivity(postContent.trim());
    setPostContent("");
  };

  if (isLoading) {
    return <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">加载中...</div>;
  }

  // Stats for sidebar
  const typeCounts = items.reduce<Record<string, number>>((acc, item) => {
    acc[item.type] = (acc[item.type] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">团队效能</p>
          <h2 className="text-2xl font-semibold">团队动态</h2>
          <p className="text-sm text-muted-foreground">团队成员的分享、成就与讨论</p>
        </div>
        <TeamApiStatus />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* Activity Stream */}
        <div className="space-y-3">
          {/* Post Composer */}
          <Card>
            <CardContent className="p-4">
              <textarea
                className="w-full resize-none rounded-md border bg-transparent p-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                rows={2}
                placeholder="分享技巧、讨论或里程碑..."
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
              />
              <div className="flex justify-end mt-2">
                <Button size="sm" disabled={!postContent.trim() || isPosting} onClick={handlePost}>
                  <Send className="h-3.5 w-3.5 mr-1" />
                  {isPosting ? "发布中..." : "发布"}
                </Button>
              </div>
            </CardContent>
          </Card>
          {items.map((item) => {
            const meta = TYPE_META[item.type];
            return (
              <Card key={item.id}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                      {item.author.name.slice(0, 1)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium">{item.author.name}</span>
                        <Badge variant="secondary" className={meta.color}>
                          <span className="flex items-center gap-1">{meta.icon}{meta.label}</span>
                        </Badge>
                        <span className="text-xs text-muted-foreground ml-auto">{formatTime(item.createdAt)}</span>
                      </div>
                      <p className="text-sm leading-relaxed">{item.content}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <button type="button" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                          <Heart className="h-3.5 w-3.5" />
                          {item.likes}
                        </button>
                        <button type="button" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                          <MessageCircle className="h-3.5 w-3.5" />
                          {item.comments}
                        </button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">动态统计</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(Object.entries(TYPE_META) as [ActivityType, typeof TYPE_META[ActivityType]][]).map(([type, meta]) => (
                <div key={type} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    {meta.icon}
                    {meta.label}
                  </span>
                  <span className="font-medium">{typeCounts[type] ?? 0}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">热门互动</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[...items]
                .sort((a, b) => b.likes - a.likes)
                .slice(0, 3)
                .map((item) => (
                  <div key={item.id} className="text-xs">
                    <p className="truncate text-foreground">{item.content.slice(0, 40)}...</p>
                    <p className="text-muted-foreground">{item.likes} 赞 · {item.comments} 评论</p>
                  </div>
                ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
