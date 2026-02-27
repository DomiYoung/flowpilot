# FlowPilot

AI 团队效能平台 — Tauri 桌面应用 (macOS + Windows)

## 架构

```
Tauri 2 (Rust) + React 19 + TypeScript + Vite
├── Proxy Manager    — sidecar 管理 Bun proxy-server
├── Config Center    — ~/.claude/ 配置可视化管理
├── Shared Library   — 内网共享提示词/Skills/MCP/账号
└── Dashboard        — 个人+团队用量分析
```

## 技术栈

| 层 | 技术 |
|----|------|
| 桌面框架 | Tauri 2 + Rust |
| 前端 | React 19 + TypeScript + Vite |
| UI | shadcn/ui + Tailwind CSS |
| 本地 DB | SQLite (Tauri SQL plugin) |
| 团队 DB | MySQL (内网 HTTP API) |
| 状态管理 | TanStack Query v5 |
| 图表 | Recharts |
| 编辑器 | CodeMirror 6 |
| Proxy | Bun + TypeScript (FlowPilot 内置 sidecar) |

## 开发

```bash
pnpm install
pnpm tauri dev
```

## 构建

```bash
pnpm tauri build
```

## 开发规范

- 见 `CLAUDE.md`
- 架构审核: `docs/architecture-review.md`
- UI 设计: `docs/stitch-designs.md`
