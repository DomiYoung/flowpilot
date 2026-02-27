import { useMemo, useState } from "react";
import {
  BookCopy,
  CloudUpload,
  Copy,
  Download,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSharedPrompts } from "@/hooks/useSharedPrompts";
import { ShareDialog } from "@/components/shared/ShareDialog";
import type { Prompt } from "@/types/database";

type PromptScope = "global" | "project";
type SortMode = "latest" | "title";

export default function SharedLibraryPage(): React.ReactElement {
  const { prompts, isLoading, createPrompt, deletePrompt, refresh } = useSharedPrompts();
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [content, setContent] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [scope, setScope] = useState<PromptScope>("global");
  const [keyword, setKeyword] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("latest");
  const [sharingPrompt, setSharingPrompt] = useState<Prompt | null>(null);

  const canSubmit = useMemo(() => {
    return title.trim().length > 0 && content.trim().length > 0 && !isLoading;
  }, [title, content, isLoading]);

  const filteredPrompts = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();

    const isProjectPrompt = (value: string | null): boolean => {
      const text = (value ?? "").toLowerCase();
      return text.includes("project") || text.includes("项目");
    };

    let result = prompts.filter((item) => {
      if (normalizedKeyword.length === 0) {
        return true;
      }
      const searchable = `${item.title} ${item.content} ${item.tags ?? ""}`.toLowerCase();
      return searchable.includes(normalizedKeyword);
    });

    if (scope === "project") {
      result = result.filter((item) => isProjectPrompt(item.tags));
    }

    const toTimestamp = (value?: string): number => {
      if (!value) {
        return 0;
      }
      const parsed = Date.parse(value);
      return Number.isNaN(parsed) ? 0 : parsed;
    };

    if (sortMode === "title") {
      result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    } else {
      result = [...result].sort(
        (a, b) => toTimestamp(b.updated_at ?? b.created_at) - toTimestamp(a.updated_at ?? a.created_at),
      );
    }

    return result;
  }, [keyword, prompts, scope, sortMode]);

  const exportedText = useMemo(() => {
    return filteredPrompts
      .map((item) => `# ${item.title}\n${item.content}\n\nTags: ${item.tags ?? "-"}\n`)
      .join("\n");
  }, [filteredPrompts]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">共享资源 / 提示词库</p>
          <h2 className="text-2xl font-semibold">共享提示词</h2>
          <p className="text-sm text-muted-foreground">统一管理团队可复用提示词，支持检索、排序与导出。</p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="gap-1">
            <Sparkles className="h-3 w-3" />
            {filteredPrompts.length} items
          </Badge>
          <Button
            variant={composerOpen ? "secondary" : "default"}
            size="sm"
            onClick={() => setComposerOpen((current) => !current)}
          >
            <CloudUpload className="mr-2 h-4 w-4" />
            {composerOpen ? "收起发布面板" : "发布我的提示词"}
          </Button>
          <Button variant="outline" size="icon" disabled={isLoading} onClick={refresh}>
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 pt-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant={scope === "global" ? "default" : "outline"} onClick={() => setScope("global")}>
              全局提示词
            </Button>
            <Button size="sm" variant={scope === "project" ? "default" : "outline"} onClick={() => setScope("project")}>
              项目提示词
            </Button>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索标题、标签、内容" className="pl-8" />
            </div>
            <Select value={sortMode} onValueChange={(value) => setSortMode(value as SortMode)}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="排序" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="latest">最新发布</SelectItem>
                <SelectItem value="title">按标题</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {composerOpen ? (
        <Card className="glass-panel">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">发布新提示词</CardTitle>
            <CardDescription>写入本地 prompts 表，后续可同步到团队 API</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-2 lg:grid-cols-2">
              <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="标题" />
              <Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="标签（逗号分隔）" />
            </div>
            <textarea
              className="min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="提示词内容"
            />
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">提示词支持 Markdown，建议包含目标、约束和示例。</p>
              <Button
                size="sm"
                disabled={!canSubmit}
                onClick={async () => {
                  await createPrompt({ title, tags, content });
                  setTitle("");
                  setTags("");
                  setContent("");
                  setComposerOpen(false);
                }}
              >
                <CloudUpload className="mr-2 h-4 w-4" />
                发布
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle className="text-base">提示词列表</CardTitle>
              <CardDescription>支持本地浏览、复制和清理</CardDescription>
            </div>
            <BookCopy className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {filteredPrompts.length === 0 ? (
              <div className="rounded-md border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
                当前条件下暂无提示词。
              </div>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {filteredPrompts.map((item, index) => {
                  const projectPrompt = ((item.tags ?? "").toLowerCase().includes("project") ||
                    (item.tags ?? "").includes("项目"));

                  return (
                    <li key={item.id} className="space-y-3 rounded-md border border-border p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-medium">{item.title}</p>
                            {index < 2 ? <Badge variant="default">推荐</Badge> : null}
                            <Badge variant="secondary">{projectPrompt ? "项目" : "全局"}</Badge>
                          </div>
                          <p className="mt-1 truncate text-xs text-muted-foreground">{item.tags ?? "未设置标签"}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isLoading}
                          onClick={async () => {
                            await deletePrompt(item.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <p className="line-clamp-4 text-sm text-muted-foreground">{item.content}</p>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={async () => {
                            await navigator.clipboard.writeText(item.content);
                          }}
                        >
                          <Copy className="mr-1 h-3 w-3" />
                          复制
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => setSharingPrompt(item)}
                        >
                          <Share2 className="mr-1 h-3 w-3" />
                          分享
                        </Button>
                        <span className="truncate text-xs text-muted-foreground">{item.updated_at ?? item.created_at ?? "-"}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">导出预览</CardTitle>
            <CardDescription>用于后续下载或同步流程</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              variant="outline"
              size="sm"
              disabled={filteredPrompts.length === 0}
              onClick={async () => {
                await navigator.clipboard.writeText(exportedText);
              }}
            >
              <Download className="mr-2 h-4 w-4" />
              复制导出内容
            </Button>

            <pre className="max-h-72 overflow-auto rounded-md border border-dashed border-border bg-muted/20 p-4 text-xs leading-5">
              {exportedText || "暂无可导出内容"}
            </pre>
          </CardContent>
        </Card>
      </div>

      <ShareDialog
        open={sharingPrompt !== null}
        onOpenChange={(open) => { if (!open) setSharingPrompt(null); }}
        prompt={sharingPrompt}
      />
    </div>
  );
}
