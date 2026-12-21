import type { User } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { toSessionUser } from "@/lib/auth/session-user";

const load = (user: object | null) => async () => user as unknown as User | null;

describe("toSessionUser", () => {
  it("treats an unreachable auth service as signed out", async () =>
    expect(
      await toSessionUser(async () => {
        throw new Error("network");
      }),
    ).toBeNull());
  it("ignores a user without an email", async () =>
    expect(await toSessionUser(load({ id: "1" }))).toBeNull());
  it("reads the name from full_name", async () =>
    expect(
      (await toSessionUser(load({ id: "1", email: "a@x.com", user_metadata: { full_name: "A" } })))?.name,
    ).toBe("A"));
});
