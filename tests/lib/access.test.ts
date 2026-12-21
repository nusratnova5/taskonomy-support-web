import { beforeEach, describe, expect, it, vi } from "vitest";

const state = { factors: [] as { status: string }[], aal: "aal1" as string | undefined, role: null as string | null };

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
  notFound: () => {
    throw new Error("not-found");
  },
}));
vi.mock("@/db/client", () => ({ getDb: () => ({}) }));
vi.mock("@/db/users", () => ({ upsertUser: async () => {} }));
vi.mock("@/db/agents", () => ({ getAgentRole: async () => state.role }));
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabase: async () => ({
    auth: {
      getUser: async () => ({ data: { user: { id: "1", email: "a@x.com", factors: state.factors } } }),
      getClaims: async () => ({ data: { claims: { aal: state.aal } } }),
    },
  }),
}));

const { getSessionUser, requireAgent, requireUser } = await import("@/lib/auth/session");

beforeEach(() => Object.assign(state, { factors: [], aal: "aal1", role: null }));

describe("access", () => {
  it("does not count a password alone when two-step sign-in is on", async () => {
    state.factors = [{ status: "verified" }];
    expect(await getSessionUser()).toBeNull();
    await expect(requireUser("/tickets")).rejects.toThrow("redirect:/login/verify?next=%2Ftickets");
  });
  it("counts the user after the second step", async () => {
    Object.assign(state, { factors: [{ status: "verified" }], aal: "aal2" });
    expect((await getSessionUser())?.email).toBe("a@x.com");
  });
  it("stays signed out if the level cannot be read", async () => {
    state.aal = undefined;
    expect(await getSessionUser()).toBeNull();
  });
  it("hides the team area from customers", async () =>
    await expect(requireAgent()).rejects.toThrow("not-found"));
  it("opens the team area to agents", async () => {
    state.role = "admin";
    expect((await requireAgent()).role).toBe("admin");
  });
});
