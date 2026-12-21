import { expect, it } from "vitest";
import { headline, today } from "@/lib/status/states";

it("never says all is well above an open incident", () => {
  expect(headline("operational", 1)).toBe("There is an open incident");
  expect(headline("operational", 0)).toBe("All parts are working");
  expect(headline("down", 1)).toBe("Part of Taskonomy is down");
});

it("dates a new entry by the team's clock", () =>
  expect(today(new Date("2026-12-21T20:00:00Z"))).toBe("2026-12-22"));
