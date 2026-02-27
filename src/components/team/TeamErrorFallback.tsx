import { AlertCircle, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface TeamErrorFallbackProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function TeamErrorFallback({
  title = "加载失败",
  message = "无法获取团队数据，请检查网络连接或 API 配置。",
  onRetry,
}: TeamErrorFallbackProps): React.ReactElement {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
        <AlertCircle className="h-8 w-8 text-muted-foreground" />
        <div className="text-center">
          <p className="text-sm font-medium">{title}</p>
          <p className="text-xs text-muted-foreground mt-1">{message}</p>
        </div>
        {onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            重试
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
