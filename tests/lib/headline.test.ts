import { expect, it } from "vitest";
import { headline, today, worst } from "@/lib/status/states";

it("says the worst thing found", () => {
  expect(headline(worst(["operational", "degraded"]))).toBe("Some parts are slower or partly affected");
  expect(headline(worst(["down", "degraded"]))).toBe("Part of this support site is not working");
  expect(headline(worst([]))).toBe("Everything is working");
});

it("dates a new entry by the team's clock", () =>
  expect(today(new Date("2026-12-21T20:00:00Z"))).toBe("2026-12-22"));
