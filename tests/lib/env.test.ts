import { describe, expect, it } from "vitest";
import { readEnv } from "@/lib/env";

const full = {
  DATABASE_URL: "postgres://localhost/x",
  AUTH_SECRET: "a".repeat(32),
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
};

describe("readEnv", () => {
  it("returns the three settings", () => expect(readEnv(full).authSecret).toBe(full.AUTH_SECRET));
  it("names the missing setting", () => expect(() => readEnv({ ...full, DATABASE_URL: "" })).toThrow(/DATABASE_URL/));
  it("rejects a short secret", () => expect(() => readEnv({ ...full, AUTH_SECRET: "a".repeat(31) })).toThrow(/AUTH_SECRET/));
});
