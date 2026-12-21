import { describe, expect, it } from "vitest";
import { assuranceLevel, needsSecondStep } from "@/lib/auth/assurance";

describe("needsSecondStep", () => {
  it.each([
    [{ currentLevel: "aal1", nextLevel: "aal2" }, true],
    [{ currentLevel: "aal2", nextLevel: "aal2" }, false],
    [{ currentLevel: "aal1", nextLevel: "aal1" }, false],
    [{ currentLevel: null, nextLevel: null }, true],
  ])("%o -> %s", (level, expected) => expect(needsSecondStep(level)).toBe(expected));
});

describe("assuranceLevel", () => {
  it("expects a second step once a factor is verified", () =>
    expect(needsSecondStep(assuranceLevel([{ status: "verified" }], "aal1"))).toBe(true));
  it("ignores a factor that was never finished", () =>
    expect(needsSecondStep(assuranceLevel([{ status: "unverified" }], "aal1"))).toBe(false));
});
