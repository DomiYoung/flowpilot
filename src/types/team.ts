// ── Team Member ──────────────────────────────────

export interface TeamMember {
  id: string;
  name: string;
  avatar?: string;
  role: string;
  department?: string;
  joinedAt: string;
}

// ── Leaderboard ──────────────────────────────────

export type LeaderboardRange = "week" | "month" | "all";

export interface LeaderboardEntry {
  rank: number;
  member: TeamMember;
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  avgLatency: number;
  successRate: number;
  /** Rank change vs previous period: positive = improved */
  rankChange: number;
}

// ── Honor Wall ───────────────────────────────────

export type BadgeCategory = "efficiency" | "quality" | "collaboration" | "innovation" | "milestone";

export interface HonorBadge {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: BadgeCategory;
  rarity: "common" | "rare" | "epic" | "legendary";
}

export interface Achievement {
  id: string;
  badge: HonorBadge;
  member: TeamMember;
  awardedAt: string;
  reason: string;
}

// ── Activity Feed ────────────────────────────────

export type ActivityType =
  | "milestone"
  | "achievement"
  | "share"
  | "tip"
  | "discussion";

export interface ActivityItem {
  id: string;
  type: ActivityType;
  author: TeamMember;
  content: string;
  createdAt: string;
  likes: number;
  comments: number;
}

// ── Team Analytics ───────────────────────────────

export interface TeamKpi {
  label: string;
  value: number;
  unit: string;
  change: number;
}

export interface DailyUsageItem {
  day: string;
  requests: number;
  tokens: number;
  cost: number;
}

export interface SkillCoverage {
  skill: string;
  memberCount: number;
  totalMembers: number;
}

export interface FrequentPrompt {
  prompt: string;
  count: number;
  lastUsed: string;
}

export interface TeamAnalyticsData {
  kpis: TeamKpi[];
  dailyUsage: DailyUsageItem[];
  skillCoverage: SkillCoverage[];
  frequentPrompts: FrequentPrompt[];
}

// ── Shared Accounts ──────────────────────────────

export interface SharedAccount {
  id: string;
  name: string;
  provider: string;
  apiFormat: "openai" | "anthropic";
  authType: "api-key" | "bearer";
  baseUrl: string;
  /** AES-256-GCM encrypted API key (base64) */
  encryptedKey: string;
  sharedBy: TeamMember;
  sharedAt: string;
  usageCount: number;
}
