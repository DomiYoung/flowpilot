import { useQuery } from "@tanstack/react-query";
import { scanSkills } from "@/lib/scan-skills";
import type { ScannedSkill, SkillApps } from "@/lib/scan-skills";

export type AppFilter = "all" | "claude" | "codex" | "gemini" | "opencode";

export function useSkills(appFilter: AppFilter = "all") {
  const skillsQuery = useQuery({
    queryKey: ["skills", "scan"],
    queryFn: scanSkills,
    staleTime: 5 * 60 * 1000,
    enabled: false, // manual trigger only (click to scan)
  });

  const skills = skillsQuery.data ?? [];

  const filteredByApp = appFilter === "all"
    ? skills
    : skills.filter((s) => s.apps[appFilter]);

  const stats = {
    total: skills.length,
    claude: skills.filter((s) => s.apps.claude).length,
    codex: skills.filter((s) => s.apps.codex).length,
    gemini: skills.filter((s) => s.apps.gemini).length,
    opencode: skills.filter((s) => s.apps.opencode).length,
  };

  return {
    skills: filteredByApp,
    allSkills: skills,
    stats,
    isLoading: skillsQuery.isFetching,
    isScanned: skillsQuery.isFetched,
    error: skillsQuery.error,
    scan: () => skillsQuery.refetch(),
  };
}

export function inferSkillIcon(skill: ScannedSkill): "code" | "language" | "storage" | "palette" {
  const text = `${skill.name} ${skill.description}`.toLowerCase();
  if (text.match(/translat|语言|i18n|locale|lang/)) return "language";
  if (text.match(/db|database|sql|storage|data|cache/)) return "storage";
  if (text.match(/design|ui|ux|css|style|theme|color|palette|format/)) return "palette";
  return "code";
}

export function enabledAppsLabel(apps: SkillApps): string[] {
  const labels: string[] = [];
  if (apps.claude) labels.push("Claude");
  if (apps.codex) labels.push("Codex");
  if (apps.gemini) labels.push("Gemini");
  if (apps.opencode) labels.push("OpenCode");
  return labels;
}

export type { ScannedSkill, SkillApps };
