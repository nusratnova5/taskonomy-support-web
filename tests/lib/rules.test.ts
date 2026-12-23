import { describe, expect, it } from "vitest";
import { startVisibility, statusAfterReply } from "@/lib/tickets/rules";

describe("statusAfterReply", () => {
  it.each([
    ["open", "agent", "waiting"],
    ["waiting", "customer", "open"],
    ["solved", "customer", "open"],
    ["closed", "customer", null],
    ["closed", "agent", null],
  ] as const)("%s + %s reply -> %s", (status, who, next) => expect(statusAfterReply(status, who)).toBe(next));
});

describe("where a new ticket starts", () => {
  it("is public only when the address says exactly that", () => {
    expect(startVisibility({ visibility: "public" })).toBe("public");
    for (const visibility of [undefined, "", "PUBLIC", "hidden", ["public", "public"]]) expect(startVisibility({ visibility })).toBe("private");
  });
});
