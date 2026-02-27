import { Badge } from "@/components/ui/badge";
import { useTeamApi } from "@/hooks/useTeamApi";

export function TeamApiStatus(): React.ReactElement {
  const { isMockMode, config, isLoading } = useTeamApi();

  if (isLoading) {
    return <Badge variant="secondary">检测中...</Badge>;
  }

  if (isMockMode) {
    return <Badge variant="outline">Mock 数据</Badge>;
  }

  return (
    <Badge variant="default" className="bg-green-600">
      已连接 · {new URL(config.baseUrl).host}
    </Badge>
  );
}
