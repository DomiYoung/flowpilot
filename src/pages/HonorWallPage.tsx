import { Award, Shield, Lightbulb, Users, Star, Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useHonorWall } from "@/hooks/useHonorWall";
import { TeamApiStatus } from "@/components/team/TeamApiStatus";
import type { BadgeCategory, HonorBadge } from "@/types/team";

const CATEGORY_META: Record<BadgeCategory, { label: string; icon: React.ReactNode }> = {
  efficiency: { label: "效率", icon: <Star className="h-4 w-4" /> },
  quality: { label: "质量", icon: <Shield className="h-4 w-4" /> },
  collaboration: { label: "协作", icon: <Users className="h-4 w-4" /> },
  innovation: { label: "创新", icon: <Lightbulb className="h-4 w-4" /> },
  milestone: { label: "里程碑", icon: <Trophy className="h-4 w-4" /> },
};

const RARITY_COLORS: Record<string, string> = {
  common: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  rare: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  epic: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
  legendary: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300",
};

const RARITY_LABELS: Record<string, string> = {
  common: "普通",
  rare: "稀有",
  epic: "史诗",
  legendary: "传说",
};

function BadgeCard({ badge }: { badge: HonorBadge }): React.ReactElement {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-lg">
        <Award className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{badge.name}</p>
        <p className="text-xs text-muted-foreground truncate">{badge.description}</p>
      </div>
      <Badge variant="secondary" className={RARITY_COLORS[badge.rarity]}>
        {RARITY_LABELS[badge.rarity]}
      </Badge>
    </div>
  );
}

export default function HonorWallPage(): React.ReactElement {
  const { achievements, badgesByCategory, isLoading } = useHonorWall();

  if (isLoading) {
    return <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">团队效能</p>
          <h2 className="text-2xl font-semibold">荣誉墙</h2>
          <p className="text-sm text-muted-foreground">团队成就与徽章展示</p>
        </div>
        <TeamApiStatus />
      </div>

      {/* Recent Achievements */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Trophy className="h-4 w-4" />
            最近获奖
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {achievements.slice(0, 5).map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-lg border p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Award className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{a.member.name}</span>
                    <Badge variant="secondary" className={RARITY_COLORS[a.badge.rarity]}>
                      {a.badge.name}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{a.reason}</p>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{a.awardedAt}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Badges by Category */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(Object.entries(badgesByCategory) as [BadgeCategory, HonorBadge[]][]).map(([cat, badges]) => (
          <Card key={cat}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                {CATEGORY_META[cat].icon}
                {CATEGORY_META[cat].label}
                <span className="text-muted-foreground font-normal">({badges.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {badges.map((badge) => (
                <BadgeCard key={badge.id} badge={badge} />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
