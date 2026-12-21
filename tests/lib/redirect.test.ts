import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/auth/redirect";

describe("safeNext", () => {
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/.//evil.com", "javascript:alert(1)", "tickets", "//", "///", "//[", "//a b", "", null])(
    "rejects %j",
    (value) => expect(safeNext(value)).toBe("/tickets"),
  );
  it("keeps a local path", () =>
    expect(safeNext("/tickets/new?topic=a")).toBe("/tickets/new?topic=a"));
});
