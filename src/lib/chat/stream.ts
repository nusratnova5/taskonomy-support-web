/** A Server-Sent Events response that cleans up after itself when the other side goes away. */
export type SendEvent = (event: { id?: number; name?: string; data: unknown }) => void;

const PING_MS = 25_000;

export function sse(request: Request, start: (send: SendEvent, close: () => void) => Promise<() => void>): Response {
  const encoder = new TextEncoder();
  let finish = () => {};
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      let done = false;
      let cleanup: (() => void) | undefined;
      const write = (text: string) => {
        if (!done) controller.enqueue(encoder.encode(text));
      };
      const ping = setInterval(() => write(": ping\n\n"), PING_MS);
      finish = () => {
        if (done) return;
        done = true;
        clearInterval(ping);
        request.signal.removeEventListener("abort", finish);
        cleanup?.();
        try {
          controller.close();
        } catch {
          // Already closed by the other side.
        }
      };
      request.signal.addEventListener("abort", finish);
      const send: SendEvent = ({ id, name, data }) =>
        write(`${id === undefined ? "" : `id: ${id}\n`}${name ? `event: ${name}\n` : ""}data: ${JSON.stringify(data)}\n\n`);
      start(send, finish).then(
        (stop) => {
          cleanup = stop;
          // The visitor may have left while we were starting.
          if (done) stop();
          else if (request.signal.aborted) finish();
        },
        (error) => {
          console.error("Chat stream failed", error);
          finish();
        },
      );
    },
    cancel: () => finish(),
  });
  return new Response(body, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-store, no-transform", connection: "keep-alive", "x-accel-buffering": "no" },
  });
}
