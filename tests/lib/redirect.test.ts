import { describe, expect, it } from "vitest";
import { requestedNext, safeNext } from "@/lib/auth/redirect";

describe("safeNext", () => {
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/.//evil.com", "javascript:alert(1)", "tickets", "//", "///", "//[", "//a b", "", null])(
    "rejects %j",
    (value) => expect(safeNext(value)).toBe("/tickets"),
  );
  it("keeps a local path", () =>
    expect(safeNext("/tickets/new?topic=a")).toBe("/tickets/new?topic=a"));
});

describe("requestedNext", () => {
  it("is null when no page was asked for", () => {
    expect(requestedNext(null)).toBeNull();
    expect(requestedNext("https://evil.com")).toBeNull();
  });
  it("keeps a local page, even the default one", () => {
    expect(requestedNext("/admin?x=1")).toBe("/admin?x=1");
    expect(requestedNext("/tickets")).toBe("/tickets");
  });
});
