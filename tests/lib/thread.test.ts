import { expect, it } from "vitest";
import { initials } from "@/lib/tickets/thread";

it("makes initials", () => {
  expect([initials("Casey Customer"), initials("ann@x.com"), initials("  ")]).toEqual(["CC", "A", "?"]);
});
