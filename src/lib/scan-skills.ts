import { readDir, readTextFile, exists } from "@tauri-apps/plugin-fs";
import { homeDir } from "@tauri-apps/api/path";

export interface ScannedSkill {
  id: string;
  name: string;
  description: string;
  directory: string;
  path: string;
  apps: SkillApps;
  isSymlink: boolean;
}

export interface SkillApps {
  claude: boolean;
  codex: boolean;
  gemini: boolean;
  opencode: boolean;
}

interface SkillMeta {
  name?: string;
  description?: string;
}

const APP_SKILL_PATHS: { app: keyof SkillApps; rel: string }[] = [
  { app: "claude", rel: ".claude/skills" },
  { app: "codex", rel: ".codex/skills" },
  { app: "gemini", rel: ".gemini/skills" },
  { app: "opencode", rel: ".config/opencode/skills" },
];

function parseFrontmatter(content: string): SkillMeta {
  const trimmed = content.replace(/^\uFEFF/, "");
  const parts = trimmed.split("---");
  if (parts.length < 3) return {};

  const yaml = parts[1]?.trim() ?? "";
  const meta: SkillMeta = {};

  for (const line of yaml.split("\n")) {
    const nameMatch = line.match(/^name:\s*(.+)/);
    if (nameMatch?.[1]) {
      meta.name = nameMatch[1].trim().replace(/^["']|["']$/g, "");
      continue;
    }
    const descMatch = line.match(/^description:\s*["']?(.+?)["']?\s*$/);
    if (descMatch?.[1]) {
      meta.description = descMatch[1].trim();
    }
  }

  return meta;
}

async function readSkillMeta(skillPath: string): Promise<SkillMeta> {
  const mdPath = `${skillPath}/SKILL.md`;
  try {
    const fileExists = await exists(mdPath);
    if (!fileExists) return {};
    const content = await readTextFile(mdPath);
    return parseFrontmatter(content);
  } catch {
    return {};
  }
}

export async function scanSkills(): Promise<ScannedSkill[]> {
  const home = await homeDir();

  // Scan each app's skills directory, collect dir_name -> apps mapping
  const skillMap = new Map<string, { path: string; apps: SkillApps; isSymlink: boolean }>();

  for (const { app, rel } of APP_SKILL_PATHS) {
    const dirPath = `${home}${rel}`;
    try {
      const dirExists = await exists(dirPath);
      if (!dirExists) continue;

      const entries = await readDir(dirPath);
      for (const entry of entries) {
        if (!entry.isDirectory && !entry.isSymlink) continue;
        if (entry.name.startsWith(".")) continue;

        const existing = skillMap.get(entry.name);
        if (existing) {
          existing.apps[app] = true;
        } else {
          const apps: SkillApps = { claude: false, codex: false, gemini: false, opencode: false };
          apps[app] = true;
          skillMap.set(entry.name, {
            path: `${dirPath}/${entry.name}`,
            apps,
            isSymlink: entry.isSymlink ?? false,
          });
        }
      }
    } catch {
      // Directory doesn't exist or not readable, skip
    }
  }

  // Parse SKILL.md for each unique skill
  const skills: ScannedSkill[] = [];

  for (const [dirName, info] of skillMap) {
    const meta = await readSkillMeta(info.path);
    skills.push({
      id: dirName,
      name: meta.name ?? dirName,
      description: meta.description ?? "",
      directory: dirName,
      path: info.path,
      apps: info.apps,
      isSymlink: info.isSymlink,
    });
  }

  skills.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));

  return skills;
}
