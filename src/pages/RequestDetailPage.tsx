import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  Cpu,
  Globe,
  Server,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRequestDetail } from "@/hooks/useRequestDetail";

function JsonViewer({ content }: { content: string | null }): React.ReactElement {
  if (!content) {
    return <p className="text-xs text-muted-foreground">无数据</p>;
  }

  let formatted: string;
  try {
    formatted = JSON.stringify(JSON.parse(content), null, 2);
  } catch {
    formatted = content;
  }

  return (
    <pre className="max-h-[400px] overflow-auto rounded-md bg-muted p-3 text-xs font-mono leading-relaxed">
      {formatted}
    </pre>
  );
}

export default function RequestDetailPage(): React.ReactElement {
  const { requestId } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const { request, detail, attempts, isLoading } = useRequestDetail(requestId ?? "");
  const [attemptsOpen, setAttemptsOpen] = useState(true);
  const [headersOpen, setHeadersOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
        加载中...
      </div>
    );
  }

  if (!request) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回
        </Button>
        <div className="rounded-md border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          请求不存在
        </div>
      </div>
    );
  }

  const ts = request.requested_at ?? request.created_at ?? "";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            状态监控 / 请求详情
          </p>
        </div>
        <h2 className="text-2xl font-semibold">请求详情</h2>
      </div>

      {/* Summary Card */}
      <Card>
        <CardContent className="py-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="font-mono text-xs">{request.model ?? "unknown"}</Badge>
              <Badge variant="secondary" className="text-xs">{request.backend ?? "-"}</Badge>
              <Badge variant={request.success === 1 ? "secondary" : "destructive"} className="text-xs">
                {request.success === 1 ? "成功" : "失败"}
              </Badge>
              {request.task_type && request.task_type !== "default" && (
                <Badge variant="outline" className="text-xs">{request.task_type}</Badge>
              )}
              {detail?.backend_url && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Globe className="h-3 w-3" />
                  {detail.backend_url}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-4">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">时间</span>
                <span className="font-medium">{ts.slice(0, 19).replace("T", " ")}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">延迟</span>
                <span className="font-medium">{request.latency_ms ?? 0}ms</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">TTFB</span>
                <span className="font-medium">{request.ttfb_ms}ms</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Coins className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">成本</span>
                <span className="font-medium">${request.cost_usd.toFixed(4)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">Input</span>
                <span className="font-medium">{request.input_tokens.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">Output</span>
                <span className="font-medium">{request.output_tokens.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">Cache R</span>
                <span className="font-medium">{request.cache_read_tokens.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">Cache W</span>
                <span className="font-medium">{request.cache_write_tokens.toLocaleString()}</span>
              </div>
            </div>
          </div>
          {request.error_message && (
            <div className="mt-3 rounded-md bg-destructive/10 p-2 text-xs text-destructive">
              {request.error_message}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Attempts */}
      {attempts.length > 0 && (
        <Card>
          <CardHeader
            className="cursor-pointer py-3"
            onClick={() => setAttemptsOpen((v) => !v)}
          >
            <div className="flex items-center gap-2">
              {attemptsOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              <CardTitle className="text-sm">路由重试 ({attempts.length})</CardTitle>
            </div>
          </CardHeader>
          {attemptsOpen && (
            <CardContent className="p-0">
              <div className="overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[60px]">#</TableHead>
                      <TableHead>提供商</TableHead>
                      <TableHead>URL</TableHead>
                      <TableHead className="text-right">状态码</TableHead>
                      <TableHead className="text-right">延迟</TableHead>
                      <TableHead className="text-center">结果</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attempts.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="text-xs">{a.attempt_order}</TableCell>
                        <TableCell className="text-xs font-medium">{a.backend_name}</TableCell>
                        <TableCell className="max-w-[250px] truncate text-xs text-muted-foreground">{a.backend_url}</TableCell>
                        <TableCell className="text-right text-xs">{a.status_code ?? "-"}</TableCell>
                        <TableCell className="text-right text-xs">{a.latency_ms != null ? `${a.latency_ms}ms` : "-"}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant={a.success === 1 ? "secondary" : "destructive"} className="text-xs">
                            {a.success === 1 ? "成功" : "失败"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          )}
        </Card>
      )}

      {/* Request / Response Body */}
      {detail && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader className="py-3">
              <CardTitle className="text-sm">Request Body</CardTitle>
            </CardHeader>
            <CardContent>
              <JsonViewer content={detail.request_body} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="py-3">
              <CardTitle className="text-sm">Response Body</CardTitle>
            </CardHeader>
            <CardContent>
              <JsonViewer content={detail.response_body} />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Headers */}
      {detail && (detail.request_headers || detail.response_headers) && (
        <Card>
          <CardHeader
            className="cursor-pointer py-3"
            onClick={() => setHeadersOpen((v) => !v)}
          >
            <div className="flex items-center gap-2">
              {headersOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              <CardTitle className="text-sm">Headers</CardTitle>
            </div>
          </CardHeader>
          {headersOpen && (
            <CardContent>
              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">Request Headers</p>
                  <JsonViewer content={detail.request_headers} />
                </div>
                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">Response Headers</p>
                  <JsonViewer content={detail.response_headers} />
                </div>
              </div>
            </CardContent>
          )}
        </Card>
      )}

      {!detail && (
        <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          该请求无详细数据（request_details 未记录）
        </div>
      )}
    </div>
  );
}
