import { describe, expect, it } from "vitest";
import { readEnv } from "@/lib/env";

const full = {
  DATABASE_URL: "postgres://localhost/x",
  NEXT_PUBLIC_SUPABASE_URL: "https://a.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "k",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
};

describe("readEnv", () => {
  it("returns the four settings", () => expect(readEnv(full).supabaseKey).toBe("k"));
  it("names the missing setting", () =>
    expect(() => readEnv({ ...full, DATABASE_URL: "" })).toThrow(/DATABASE_URL/));
});
