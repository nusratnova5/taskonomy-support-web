import { describe, expect, it } from "vitest";
import { statusAfterReply } from "@/lib/tickets/rules";

describe("statusAfterReply", () => {
  it.each([
    ["open", "agent", "waiting"],
    ["waiting", "customer", "open"],
    ["solved", "customer", "open"],
    ["closed", "customer", null],
    ["closed", "agent", null],
  ] as const)("%s + %s reply -> %s", (status, who, next) => expect(statusAfterReply(status, who)).toBe(next));
});
