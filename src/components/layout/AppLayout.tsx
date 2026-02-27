import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  Activity,
  Award,
  BarChart3,
  Blocks,
  BookOpen,
  ClipboardList,
  Gauge,
  MessageSquare,
  Moon,
  Puzzle,
  Server,
  Settings,
  Sliders,
  Sun,
  Trophy,
  TrendingUp,
  UserCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/useTheme";
import { useFontSize, type FontSize } from "@/hooks/useFontSize";
import { usePlanningMode } from "@/hooks/usePlanningMode";
import { SettingsDialog } from "@/components/settings/SettingsDialog";

interface AppLayoutProps {
  userName: string;
}

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    title: "",
    items: [
      { label: "概览", to: "/dashboard", icon: <Gauge className="h-4 w-4" /> },
    ],
  },
  {
    title: "代理",
    items: [
      { label: "请求日志", to: "/requests", icon: <ClipboardList className="h-4 w-4" /> },
      { label: "提供商管理", to: "/backends", icon: <Server className="h-4 w-4" /> },
      { label: "代理设置", to: "/proxy-settings", icon: <Sliders className="h-4 w-4" /> },
    ],
  },
  {
    title: "分析",
    items: [
      { label: "用量分析", to: "/usage", icon: <TrendingUp className="h-4 w-4" /> },
      { label: "对话统计", to: "/conversations", icon: <MessageSquare className="h-4 w-4" /> },
    ],
  },
  {
    title: "团队效能",
    items: [
      { label: "排行榜", to: "/leaderboard", icon: <Trophy className="h-4 w-4" /> },
      { label: "荣誉墙", to: "/honor", icon: <Award className="h-4 w-4" /> },
      { label: "团队分析", to: "/team-analytics", icon: <BarChart3 className="h-4 w-4" /> },
      { label: "团队动态", to: "/activity", icon: <Activity className="h-4 w-4" /> },
    ],
  },
  {
    title: "工具箱",
    items: [
      { label: "Skills", to: "/skills", icon: <Puzzle className="h-4 w-4" /> },
      { label: "MCP 服务", to: "/mcp", icon: <Blocks className="h-4 w-4" /> },
      { label: "提示词库", to: "/prompts", icon: <BookOpen className="h-4 w-4" /> },
    ],
  },
  {
    title: "",
    items: [
      { label: "设置", to: "/settings", icon: <Settings className="h-4 w-4" /> },
    ],
  },
];

export function AppLayout({ userName }: AppLayoutProps): React.ReactElement {
  const { pathname } = useLocation();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { fontSize, setFontSize } = useFontSize();
  const { planningMode, isLoading: planningModeLoading, togglePlanningMode } = usePlanningMode();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <aside className="flex h-screen w-60 flex-shrink-0 flex-col border-r border-border bg-card/60 p-4 overflow-y-auto">
        <div className="mb-8 flex items-center gap-2 px-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
            FP
          </div>
          <div>
            <h1 className="text-base font-semibold leading-tight">FlowPilot</h1>
            <p className="text-[10px] text-muted-foreground">AI Team Efficiency</p>
          </div>
        </div>

        <nav className="space-y-4">
          {navGroups.map((group, gi) => (
            <div key={gi}>
              {group.title && (
                <p className="mb-1 px-3 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {group.title}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  if (item.to === "/settings") {
                    return (
                      <button
                        key={item.to}
                        type="button"
                        onClick={() => setSettingsOpen(true)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                          "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                        )}
                      >
                        {item.icon}
                        {item.label}
                      </button>
                    );
                  }
                  const active = pathname.startsWith(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      )}
                    >
                      {item.icon}
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 flex-shrink-0 items-center justify-between border-b border-border px-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <UserCircle2 className="h-4 w-4" />
            <span>{userName}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-md border border-border px-2 py-1">
              <Sun className="h-4 w-4 text-muted-foreground" />
              <Switch checked={resolvedTheme === "dark"} onCheckedChange={toggleTheme} />
              <Moon className="h-4 w-4 text-muted-foreground" />
            </div>

            <Select value={fontSize} onValueChange={(value: FontSize) => setFontSize(value)}>
              <SelectTrigger className="w-[130px]">
                <SelectValue placeholder="Font size" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="small">Small</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="large">Large</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant={planningMode ? "default" : "outline"}
              size="sm"
              disabled={planningModeLoading}
              onClick={async () => {
                await togglePlanningMode();
              }}
            >
              {planningMode ? "Planning: ON" : "Planning: OFF"}
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
}
