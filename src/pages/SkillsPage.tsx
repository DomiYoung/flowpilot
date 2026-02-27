import { useState } from "react";
import {
  Code,
  Database,
  Globe,
  Link,
  Loader2,
  Palette,
  Puzzle,
  ScanSearch,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  useSkills,
  inferSkillIcon,
  enabledAppsLabel,
  type AppFilter,
} from "@/hooks/useSkills";

const ICON_MAP = {
  code: Code,
  language: Globe,
  storage: Database,
  palette: Palette,
} as const;

const APP_FILTERS: { value: AppFilter; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "claude", label: "Claude" },
  { value: "codex", label: "Codex" },
  { value: "gemini", label: "Gemini" },
  { value: "opencode", label: "OpenCode" },
];

const APP_BADGE_COLORS: Record<string, string> = {
  Claude: "bg-orange-600 hover:bg-orange-600",
  Codex: "bg-green-600 hover:bg-green-600",
  Gemini: "bg-blue-600 hover:bg-blue-600",
  OpenCode: "bg-indigo-600 hover:bg-indigo-600",
};

export default function SkillsPage(): React.ReactElement {
  const [search, setSearch] = useState("");
  const [appFilter, setAppFilter] = useState<AppFilter>("all");
  const { skills, stats, isLoading, isScanned, error, scan } = useSkills(appFilter);

  const filtered = skills.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.description.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          系统配置 / 技能管理
        </p>
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-semibold">技能管理</h2>
          {isScanned && (
            <>
              <Badge variant="secondary">{stats.total} 个技能</Badge>
              {stats.claude > 0 && <Badge variant="outline" className="text-xs">Claude {stats.claude}</Badge>}
              {stats.codex > 0 && <Badge variant="outline" className="text-xs">Codex {stats.codex}</Badge>}
            </>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          扫描本地 Skills 目录，管理 Claude Code、Codex、Gemini 等应用的技能。
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索技能..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              disabled={!isScanned}
            />
          </div>
          {isScanned && (
            <div className="flex items-center gap-1">
              {APP_FILTERS.map((f) => (
                <Button
                  key={f.value}
                  variant={appFilter === f.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setAppFilter(f.value)}
                  className="text-xs"
                >
                  {f.label}
                </Button>
              ))}
            </div>
          )}
        </div>
        <Button size="sm" onClick={() => scan()} disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <ScanSearch className="mr-2 h-4 w-4" />
          )}
          {isScanned ? "重新扫描" : "扫描技能"}
        </Button>
      </div>

      {/* Not scanned yet */}
      {!isScanned && !isLoading && (
        <div className="rounded-md border border-dashed border-border p-12 text-center">
          <ScanSearch className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <p className="mt-3 text-sm font-medium">点击「扫描技能」开始</p>
          <p className="mt-1 text-xs text-muted-foreground">
            将扫描 ~/.claude/skills/、~/.codex/skills/、~/.gemini/skills/ 等目录
          </p>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-sm text-muted-foreground">扫描技能目录...</span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          扫描失败: {String(error)}
        </div>
      )}

      {/* Skill Cards */}
      {isScanned && !isLoading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((skill) => {
            const iconKey = inferSkillIcon(skill);
            const IconComponent = ICON_MAP[iconKey];
            const appLabels = enabledAppsLabel(skill.apps);
            return (
              <Card key={skill.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-muted">
                        <IconComponent className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div>
                        <CardTitle className="text-sm">{skill.name}</CardTitle>
                        <div className="mt-1 flex items-center gap-1">
                          {appLabels.map((label) => (
                            <Badge
                              key={label}
                              className={`text-xs ${APP_BADGE_COLORS[label] ?? ""}`}
                            >
                              {label}
                            </Badge>
                          ))}
                          {appLabels.length === 0 && (
                            <Badge variant="secondary" className="text-xs">未启用</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    {skill.isSymlink && (
                      <Link className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <CardDescription className="text-xs line-clamp-2">
                    {skill.description || "无描述"}
                  </CardDescription>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-xs font-mono">
                      {skill.directory}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {isScanned && !isLoading && filtered.length === 0 && skills.length > 0 && (
        <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          没有找到匹配的技能。
        </div>
      )}

      {isScanned && !isLoading && skills.length === 0 && !error && (
        <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          未找到任何技能目录。
        </div>
      )}

      {/* Bottom CTA */}
      <Card>
        <CardContent className="flex items-center gap-4 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
            <Puzzle className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium">配置新技能</p>
            <p className="text-xs text-muted-foreground">
              添加自定义 Skills 或 Agents，扩展 AI 助手的能力边界。
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
