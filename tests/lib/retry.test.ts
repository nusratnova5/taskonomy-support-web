import { expect, it, vi } from "vitest";
import { describeError, isTemporary, withRetry } from "@/lib/mail/send";

const wait = vi.fn(async () => {});
const fail = (props: object) => Object.assign(new Error("nope"), props);

it("tries again after a network problem or a try-later answer, and only once", async () => {
  for (const error of [fail({ code: "ETIMEDOUT" }), fail({ code: "ECONNECTION" }), fail({ responseCode: 451 })]) {
    const attempt = vi.fn().mockRejectedValueOnce(error).mockResolvedValueOnce(undefined);
    expect(await withRetry(attempt, wait)).toEqual({ ok: true, attempts: 2 });
  }
  const always = vi.fn().mockRejectedValue(fail({ code: "ETIMEDOUT" }));
  expect(await withRetry(always, wait)).toMatchObject({ ok: false, attempts: 2 });
  expect(always).toHaveBeenCalledTimes(2);
});

it("does not retry a wrong password or a refused address", async () => {
  for (const error of [fail({ code: "EAUTH", responseCode: 535 }), fail({ responseCode: 550 }), new Error("odd")]) {
    const attempt = vi.fn().mockRejectedValue(error);
    expect(await withRetry(attempt, wait)).toMatchObject({ ok: false, attempts: 1 });
    expect(attempt).toHaveBeenCalledTimes(1);
  }
  expect(isTemporary(fail({ responseCode: 535 }))).toBe(false);
});

it("describes a failure without the message it was sending", () => {
  expect(describeError(fail({ code: "EAUTH" }))).toBe("EAUTH: nope");
  expect(describeError("x")).toBe("x");
});
