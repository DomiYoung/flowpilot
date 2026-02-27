import type {
  TeamMember,
  LeaderboardEntry,
  LeaderboardRange,
  HonorBadge,
  Achievement,
  BadgeCategory,
  ActivityItem,
  TeamAnalyticsData,
  TeamKpi,
  DailyUsageItem,
  SkillCoverage,
  FrequentPrompt,
} from "@/types/team";

// ── Helpers ──────────────────────────────────────

function pick<T>(arr: T[], i: number): T {
  const item = arr[i];
  if (!item) throw new Error(`mock index ${i} out of bounds`);
  return item;
}

// ── Seed Members ─────────────────────────────────

const MEMBERS: TeamMember[] = [
  { id: "m1", name: "张明", role: "Senior Engineer", department: "AI Platform", joinedAt: "2024-03-01" },
  { id: "m2", name: "李薇", role: "Tech Lead", department: "AI Platform", joinedAt: "2023-11-15" },
  { id: "m3", name: "王浩", role: "Engineer", department: "Backend", joinedAt: "2024-06-20" },
  { id: "m4", name: "陈雪", role: "Senior Engineer", department: "Frontend", joinedAt: "2024-01-10" },
  { id: "m5", name: "赵磊", role: "Engineer", department: "Data", joinedAt: "2024-08-05" },
  { id: "m6", name: "刘洋", role: "Staff Engineer", department: "Infra", joinedAt: "2023-06-01" },
  { id: "m7", name: "孙婷", role: "Engineer", department: "AI Platform", joinedAt: "2025-01-12" },
  { id: "m8", name: "周杰", role: "Senior Engineer", department: "Backend", joinedAt: "2024-04-18" },
];

// ── Leaderboard ──────────────────────────────────

const MULTIPLIER: Record<LeaderboardRange, number> = { week: 1, month: 4, all: 20 };

export function getMockLeaderboard(range: LeaderboardRange): LeaderboardEntry[] {
  const m = MULTIPLIER[range];
  const base = [
    { member: pick(MEMBERS, 1), requests: 342, tokens: 2_450_000, cost: 48.5, latency: 1200, success: 98.2, change: 0 },
    { member: pick(MEMBERS, 0), requests: 298, tokens: 1_980_000, cost: 39.2, latency: 1350, success: 97.5, change: 1 },
    { member: pick(MEMBERS, 5), requests: 275, tokens: 1_820_000, cost: 36.1, latency: 1100, success: 99.1, change: -1 },
    { member: pick(MEMBERS, 3), requests: 210, tokens: 1_540_000, cost: 28.7, latency: 1450, success: 96.8, change: 2 },
    { member: pick(MEMBERS, 7), requests: 185, tokens: 1_200_000, cost: 22.3, latency: 1280, success: 97.0, change: 0 },
    { member: pick(MEMBERS, 2), requests: 156, tokens: 980_000, cost: 18.9, latency: 1520, success: 95.5, change: -2 },
    { member: pick(MEMBERS, 4), requests: 132, tokens: 870_000, cost: 15.4, latency: 1380, success: 96.2, change: 1 },
    { member: pick(MEMBERS, 6), requests: 98, tokens: 620_000, cost: 11.8, latency: 1600, success: 94.8, change: 0 },
  ];

  return base.map((b, i) => ({
    rank: i + 1,
    member: b.member,
    totalRequests: Math.round(b.requests * m),
    totalTokens: Math.round(b.tokens * m),
    totalCost: Math.round(b.cost * m * 100) / 100,
    avgLatency: b.latency,
    successRate: b.success,
    rankChange: b.change,
  }));
}

// ── Honor Wall ───────────────────────────────────

const BADGES: HonorBadge[] = [
  { id: "b1", name: "效率之星", description: "单周请求数 Top 1", icon: "star", category: "efficiency", rarity: "rare" },
  { id: "b2", name: "质量卫士", description: "连续 30 天成功率 > 99%", icon: "shield", category: "quality", rarity: "epic" },
  { id: "b3", name: "知识分享者", description: "分享 10+ 个提示词", icon: "share", category: "collaboration", rarity: "common" },
  { id: "b4", name: "创新先锋", description: "首个使用新模型的成员", icon: "lightbulb", category: "innovation", rarity: "rare" },
  { id: "b5", name: "万次里程碑", description: "累计请求达 10,000 次", icon: "trophy", category: "milestone", rarity: "legendary" },
  { id: "b6", name: "省钱达人", description: "月均成本低于团队平均 30%", icon: "piggy-bank", category: "efficiency", rarity: "rare" },
  { id: "b7", name: "团队导师", description: "帮助 3+ 新成员上手", icon: "users", category: "collaboration", rarity: "epic" },
  { id: "b8", name: "速度之王", description: "平均延迟低于 1s", icon: "zap", category: "efficiency", rarity: "rare" },
  { id: "b9", name: "全能选手", description: "使用过所有提供商", icon: "globe", category: "innovation", rarity: "common" },
  { id: "b10", name: "百日坚持", description: "连续 100 天活跃", icon: "flame", category: "milestone", rarity: "epic" },
];

export function getMockAchievements(): Achievement[] {
  return [
    { id: "a1", badge: pick(BADGES, 4), member: pick(MEMBERS, 1), awardedAt: "2026-02-15", reason: "累计请求突破 10,000 次" },
    { id: "a2", badge: pick(BADGES, 1), member: pick(MEMBERS, 5), awardedAt: "2026-02-14", reason: "连续 30 天成功率 99.1%" },
    { id: "a3", badge: pick(BADGES, 0), member: pick(MEMBERS, 0), awardedAt: "2026-02-12", reason: "本周请求数 342 次，排名第一" },
    { id: "a4", badge: pick(BADGES, 6), member: pick(MEMBERS, 3), awardedAt: "2026-02-10", reason: "指导 3 位新成员完成上手" },
    { id: "a5", badge: pick(BADGES, 3), member: pick(MEMBERS, 2), awardedAt: "2026-02-08", reason: "首个使用 Gemini 2.0 的成员" },
    { id: "a6", badge: pick(BADGES, 2), member: pick(MEMBERS, 7), awardedAt: "2026-02-05", reason: "分享了 12 个高质量提示词" },
    { id: "a7", badge: pick(BADGES, 9), member: pick(MEMBERS, 1), awardedAt: "2026-02-01", reason: "连续活跃 100 天" },
    { id: "a8", badge: pick(BADGES, 5), member: pick(MEMBERS, 4), awardedAt: "2026-01-28", reason: "月均成本仅 $11.8，低于平均 35%" },
  ];
}

export function getMockBadges(): HonorBadge[] {
  return BADGES;
}

export function getMockBadgesByCategory(): Record<BadgeCategory, HonorBadge[]> {
  const grouped: Record<BadgeCategory, HonorBadge[]> = {
    efficiency: [],
    quality: [],
    collaboration: [],
    innovation: [],
    milestone: [],
  };
  for (const badge of BADGES) {
    grouped[badge.category].push(badge);
  }
  return grouped;
}

// ── Activity Feed ────────────────────────────────

export function getMockActivityFeed(): ActivityItem[] {
  return [
    { id: "act1", type: "milestone", author: pick(MEMBERS, 1), content: "累计请求突破 10,000 次！感谢 FlowPilot 的路由优化，省了不少钱 💰", createdAt: "2026-02-16T09:30:00", likes: 12, comments: 3 },
    { id: "act2", type: "tip", author: pick(MEMBERS, 0), content: "发现一个好用的 prompt 技巧：在 system prompt 里加 \"think step by step\" 可以显著提升代码生成质量", createdAt: "2026-02-16T08:15:00", likes: 8, comments: 5 },
    { id: "act3", type: "achievement", author: pick(MEMBERS, 5), content: "获得「质量卫士」徽章 🛡️ 连续 30 天成功率 > 99%", createdAt: "2026-02-15T17:00:00", likes: 15, comments: 2 },
    { id: "act4", type: "share", author: pick(MEMBERS, 3), content: "分享了一个 React 组件生成的提示词模板，大家可以在提示词库里找到", createdAt: "2026-02-15T14:20:00", likes: 6, comments: 1 },
    { id: "act5", type: "discussion", author: pick(MEMBERS, 2), content: "大家觉得 Gemini 2.0 和 Claude 4 在代码审查场景下哪个更好用？我测试下来感觉各有优劣", createdAt: "2026-02-15T11:00:00", likes: 4, comments: 8 },
    { id: "act6", type: "milestone", author: pick(MEMBERS, 7), content: "本周团队总请求数突破 1,500 次，创历史新高！", createdAt: "2026-02-14T18:00:00", likes: 20, comments: 4 },
    { id: "act7", type: "tip", author: pick(MEMBERS, 4), content: "用 fill-first 路由策略 + DeepSeek 作为主力，成本降低了 40%，推荐给预算敏感的场景", createdAt: "2026-02-14T10:30:00", likes: 11, comments: 6 },
    { id: "act8", type: "share", author: pick(MEMBERS, 6), content: "整理了一份 MCP 服务配置最佳实践，已经放到团队文档里了", createdAt: "2026-02-13T16:45:00", likes: 7, comments: 2 },
  ];
}

// ── Team Analytics ───────────────────────────────

function generateDailyUsage(days: number): DailyUsageItem[] {
  const items: DailyUsageItem[] = [];
  const now = new Date("2026-02-16");
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dayStr = d.toISOString().slice(0, 10);
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
    const base = isWeekend ? 80 : 200;
    const jitter = Math.round((Math.sin(i * 1.3) + 1) * 40);
    items.push({
      day: dayStr,
      requests: base + jitter,
      tokens: (base + jitter) * 6500,
      cost: Math.round((base + jitter) * 0.18 * 100) / 100,
    });
  }
  return items;
}

export function getMockTeamAnalytics(days: number): TeamAnalyticsData {
  const dailyUsage = generateDailyUsage(days);
  const totalReqs = dailyUsage.reduce((s, d) => s + d.requests, 0);
  const totalTokens = dailyUsage.reduce((s, d) => s + d.tokens, 0);
  const totalCost = dailyUsage.reduce((s, d) => s + d.cost, 0);

  const kpis: TeamKpi[] = [
    { label: "团队总请求", value: totalReqs, unit: "次", change: 12.5 },
    { label: "总 Token 消耗", value: totalTokens, unit: "tokens", change: 8.3 },
    { label: "总成本", value: Math.round(totalCost * 100) / 100, unit: "USD", change: -5.2 },
    { label: "活跃成员", value: MEMBERS.length, unit: "人", change: 14.3 },
  ];

  const skillCoverage: SkillCoverage[] = [
    { skill: "代码生成", memberCount: 8, totalMembers: 8 },
    { skill: "代码审查", memberCount: 6, totalMembers: 8 },
    { skill: "文档写作", memberCount: 5, totalMembers: 8 },
    { skill: "Bug 修复", memberCount: 7, totalMembers: 8 },
    { skill: "架构设计", memberCount: 3, totalMembers: 8 },
    { skill: "测试生成", memberCount: 4, totalMembers: 8 },
  ];

  const frequentPrompts: FrequentPrompt[] = [
    { prompt: "帮我审查这段代码的安全性", count: 45, lastUsed: "2026-02-16" },
    { prompt: "生成单元测试", count: 38, lastUsed: "2026-02-16" },
    { prompt: "重构这个函数，提升可读性", count: 32, lastUsed: "2026-02-15" },
    { prompt: "解释这段代码的逻辑", count: 28, lastUsed: "2026-02-16" },
    { prompt: "优化 SQL 查询性能", count: 21, lastUsed: "2026-02-14" },
  ];

  return { kpis, dailyUsage, skillCoverage, frequentPrompts };
}
