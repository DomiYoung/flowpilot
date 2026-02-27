import { useEffect, useState } from "react";
import { query } from "@/lib/db";
import type { ProxyRequest, RequestDetail, RequestAttempt } from "@/types/database";

export function useRequestDetail(requestId: string) {
  const [request, setRequest] = useState<ProxyRequest | null>(null);
  const [detail, setDetail] = useState<RequestDetail | null>(null);
  const [attempts, setAttempts] = useState<RequestAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!requestId) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function load() {
      setIsLoading(true);
      try {
        const reqRows = await query<ProxyRequest>("SELECT * FROM proxy_requests WHERE id = ?", [requestId]);
        const request = reqRows[0] ?? null;

        const detailRequestId: string | number | null = request?.request_id ?? requestId;

        const [detailRows, attemptRows] = detailRequestId == null
          ? [[], []]
          : await Promise.all([
              query<RequestDetail>("SELECT * FROM request_details WHERE request_id = ?", [detailRequestId]),
              query<RequestAttempt>(
                "SELECT * FROM request_attempts WHERE request_id = ? ORDER BY attempt_order ASC",
                [detailRequestId],
              ),
            ]);

        if (!cancelled) {
          setRequest(request);
          setDetail(detailRows[0] ?? null);
          setAttempts(attemptRows);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [requestId]);

  return { request, detail, attempts, isLoading };
}
