import { beforeEach, describe, expect, it, vi } from "vitest";

type Found = { user: { id: string; email: string; name: string; emailVerified: boolean } } | null;
const state = { session: null as Found, role: null as string | null, broken: false };

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
  notFound: () => {
    throw new Error("not-found");
  },
}));
vi.mock("@/db/client", () => ({ getDb: () => ({}) }));
vi.mock("@/db/agents", () => ({ getAgent: async () => (state.role ? { email: "a@x.com", role: state.role, scope: "all" } : null) }));
vi.mock("@/lib/auth/server", () => ({
  getAuth: () => ({
    api: {
      getSession: async () => {
        if (state.broken) throw new Error("no database");
        return state.session;
      },
    },
  }),
}));

const { getSessionUser, requireAgent, requireUser } = await import("@/lib/auth/session");

const user = { id: "1", email: "a@x.com", name: "A", emailVerified: true };
beforeEach(() => Object.assign(state, { session: { user }, role: null, broken: false }));

describe("access", () => {
  it("sends a visitor without a session to sign in", async () => {
    state.session = null;
    await expect(requireUser("/tickets")).rejects.toThrow("redirect:/login?next=%2Ftickets");
  });
  it("does not count an unconfirmed address", async () => {
    state.session = { user: { ...user, emailVerified: false } };
    expect(await getSessionUser()).toBeNull();
  });
  it("is signed out when the session cannot be read", async () => {
    state.broken = true;
    expect(await getSessionUser()).toBeNull();
  });
  it("hides the team area from customers", async () => {
    await expect(requireAgent()).rejects.toThrow("not-found");
  });
  it("opens the team area to agents", async () => {
    state.role = "admin";
    expect((await requireAgent()).role).toBe("admin");
  });
});
