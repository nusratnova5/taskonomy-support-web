import { afterEach, describe, expect, it, vi } from "vitest";
import { withDeadline } from "@/lib/deadline";

afterEach(() => {
  vi.useRealTimers();
});

describe("withDeadline", () => {
  it("passes a quick result through", async () =>
    expect(await withDeadline(Promise.resolve("ok"), 1000)).toBe("ok"));
  it("gives up on a call that never answers", async () => {
    vi.useFakeTimers();
    const result = expect(withDeadline(new Promise(() => {}), 3000)).rejects.toThrow("3000");
    await vi.advanceTimersByTimeAsync(3000);
    await result;
  });
});
