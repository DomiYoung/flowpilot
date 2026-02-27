import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip";
import { useProxyRequestsPaginated, useFilterOptions } from "@/hooks/useProxyRequestsPaginated";

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function RequestsPage(): React.ReactElement {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [filterBackend, setFilterBackend] = useState<string>("");
  const [filterSuccess, setFilterSuccess] = useState<string>("");
  const [filterModel, setFilterModel] = useState<string>("");
  const pageSize = 20;

  const filters = useMemo(
    () => ({
      backend: filterBackend || undefined,
      success: filterSuccess === "" ? undefined : Number(filterSuccess),
      model: filterModel || undefined,
      page,
      pageSize,
    }),
    [filterBackend, filterSuccess, filterModel, page],
  );

  const { result, isLoading } = useProxyRequestsPaginated(filters);
  const { backends, models } = useFilterOptions();

  const resetFilters = () => {
    setFilterBackend("");
    setFilterSuccess("");
    setFilterModel("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">代理 / 请求日志</p>
        <h2 className="text-2xl font-semibold">请求日志</h2>
        <p className="text-sm text-muted-foreground">查看所有代理请求的详细记录。</p>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">请求列表</CardTitle>
            <CardDescription>
              共 {result.total.toLocaleString()} 条 · 第 {result.page}/{result.totalPages || 1} 页
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={filterBackend} onValueChange={(v) => { setFilterBackend(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="h-8 w-[130px]">
                <SelectValue placeholder="提供商" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部提供商</SelectItem>
                {backends.map((b) => (
                  <SelectItem key={b} value={b}>{b}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterSuccess} onValueChange={(v) => { setFilterSuccess(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="h-8 w-[100px]">
                <SelectValue placeholder="状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="1">成功</SelectItem>
                <SelectItem value="0">失败</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterModel} onValueChange={(v) => { setFilterModel(v === "all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="h-8 w-[150px]">
                <SelectValue placeholder="模型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部模型</SelectItem>
                {models.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(filterBackend || filterSuccess || filterModel) ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>清除筛选</Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <TooltipProvider>
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>时间</TableHead>
                  <TableHead>模型</TableHead>
                  <TableHead>提供商</TableHead>
                  <TableHead className="text-right">Input</TableHead>
                  <TableHead className="text-right">Output</TableHead>
                  <TableHead className="text-right">成本</TableHead>
                  <TableHead className="text-right">延迟</TableHead>
                  <TableHead className="text-right">TTFB</TableHead>
                  <TableHead className="text-center">状态</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">加载中...</TableCell>
                  </TableRow>
                ) : result.rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">暂无请求数据</TableCell>
                  </TableRow>
                ) : (
                  result.rows.map((row) => (
                    <TableRow
                      key={row.id}
                      className={`cursor-pointer hover:bg-muted/50 ${row.success === 0 ? "bg-destructive/5" : ""}`}
                      onClick={() => navigate(`/requests/${row.id}`)}
                    >
                      <TableCell className="text-xs text-muted-foreground">
                        {(row.requested_at ?? row.created_at ?? "").slice(5, 16)}
                      </TableCell>
                      <TableCell className="max-w-[120px] truncate text-xs">{row.model ?? "-"}</TableCell>
                      <TableCell className="text-xs">{row.backend ?? "-"}</TableCell>
                      <TableCell className="text-right text-xs">{formatTokens(row.input_tokens)}</TableCell>
                      <TableCell className="text-right text-xs">{formatTokens(row.output_tokens)}</TableCell>
                      <TableCell className="text-right text-xs">${row.cost_usd.toFixed(3)}</TableCell>
                      <TableCell className="text-right text-xs">
                        {row.latency_ms != null ? `${row.latency_ms}ms` : "-"}
                      </TableCell>
                      <TableCell className="text-right text-xs">
                        {row.ttfb_ms > 0 ? `${row.ttfb_ms}ms` : "-"}
                      </TableCell>
                      <TableCell className="text-center">
                        {row.success === 1 ? (
                          <Badge variant="secondary" className="text-xs">成功</Badge>
                        ) : (
                          <Tooltip>
                            <TooltipTrigger>
                              <Badge variant="destructive" className="text-xs">失败</Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="max-w-[300px] text-xs">{row.error_message ?? "未知错误"}</p>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          </TooltipProvider>

          {result.totalPages > 1 && (
            <div className="flex items-center justify-between border-t px-4 py-3">
              <p className="text-xs text-muted-foreground">
                显示 {(result.page - 1) * pageSize + 1}-{Math.min(result.page * pageSize, result.total)} / {result.total}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="px-2 text-sm">{page} / {result.totalPages}</span>
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= result.totalPages} onClick={() => setPage((p) => p + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
