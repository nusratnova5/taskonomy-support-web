import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { sse } from "@/lib/chat/stream";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const text = (chunk?: Uint8Array) => new TextDecoder().decode(chunk);

it("writes events in the event-stream format", async () => {
  const controller = new AbortController();
  const response = sse(new Request("http://x/", { signal: controller.signal }), async (send) => {
    send({ id: 7, name: "message", data: { body: "hi" } });
    return () => {};
  });
  expect(response.headers.get("content-type")).toBe("text/event-stream");
  expect(response.headers.get("cache-control")).toContain("no-store");
  const reader = response.body!.getReader();
  expect(text((await reader.read()).value)).toBe('id: 7\nevent: message\ndata: {"body":"hi"}\n\n');
  controller.abort();
});

it("pings every 25 seconds so the connection is not dropped", async () => {
  const controller = new AbortController();
  const response = sse(new Request("http://x/", { signal: controller.signal }), async () => () => {});
  const reader = response.body!.getReader();
  await vi.advanceTimersByTimeAsync(25_000);
  expect(text((await reader.read()).value)).toBe(": ping\n\n");
  controller.abort();
});

it("cleans up when the visitor goes away", async () => {
  const controller = new AbortController();
  const cleanup = vi.fn();
  sse(new Request("http://x/", { signal: controller.signal }), async () => cleanup);
  await vi.advanceTimersByTimeAsync(0);
  controller.abort();
  await vi.advanceTimersByTimeAsync(0);
  expect(cleanup).toHaveBeenCalledTimes(1);
});

it("cleans up even if the visitor left before it started", async () => {
  const controller = new AbortController();
  controller.abort();
  const cleanup = vi.fn();
  sse(new Request("http://x/", { signal: controller.signal }), async () => cleanup);
  await vi.advanceTimersByTimeAsync(0);
  expect(cleanup).toHaveBeenCalledTimes(1);
});
