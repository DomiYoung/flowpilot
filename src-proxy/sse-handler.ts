/**
 * SSE Handler: Server-Sent Events streaming utilities.
 * Adapted for FlowPilot standalone proxy.
 */

import type { SSEEvent } from "./types";

const READ_TIMEOUT_MS = 90_000;

function readWithTimeout(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  timeoutMs: number
): Promise<{ done: boolean; value?: Uint8Array }> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`SSE read timeout after ${timeoutMs}ms`)),
      timeoutMs
    );
    reader.read().then(
      (result) => { clearTimeout(timer); resolve(result); },
      (err: unknown) => { clearTimeout(timer); reject(err); }
    );
  });
}

export async function* parseSSEStream(
  response: Response,
  timeoutMs = READ_TIMEOUT_MS
): AsyncGenerator<SSEEvent> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Response body is not readable");

  const decoder = new TextDecoder();
  let buffer = "";
  let currentEvent: string | undefined;

  try {
    while (true) {
      const { done, value } = await readWithTimeout(reader, timeoutMs);
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (line.startsWith("event: ")) {
          currentEvent = line.slice(7).trim();
        } else if (line.startsWith("data: ")) {
          yield { event: currentEvent, data: line.slice(6) };
          currentEvent = undefined;
        } else if (line === "") {
          currentEvent = undefined;
        }
      }
    }

    if (buffer.startsWith("data: ")) {
      yield { event: currentEvent, data: buffer.slice(6) };
    }
  } finally {
    reader.releaseLock();
  }
}

export function createSSEResponse(
  generator: AsyncGenerator<SSEEvent>,
  status = 200
): Response {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async pull(controller) {
      try {
        const { done, value } = await generator.next();
        if (done) {
          controller.close();
          return;
        }
        let frame = "";
        if (value.event) frame += `event: ${value.event}\n`;
        frame += `data: ${value.data}\n\n`;
        controller.enqueue(encoder.encode(frame));
      } catch (err) {
        const message = err instanceof Error ? err.message : "Stream interrupted";
        const errorEvent =
          `event: error\ndata: ${JSON.stringify({
            type: "error",
            error: { type: "overloaded_error", message: `Backend stream error: ${message}` },
          })}\n\n`;
        try {
          controller.enqueue(encoder.encode(errorEvent));
        } catch {
          // Controller may already be errored
        }
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
