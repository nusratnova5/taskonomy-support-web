import { beforeEach, describe, expect, it, vi } from "vitest";

type Found = { user: { id: string; email: string; name: string; emailVerified: boolean } } | null;
const state = { session: null as Found, path: "", role: null as string | null, pages: [] as string[], broken: false };

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers(state.path ? { "x-path": state.path } : {}) }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
  notFound: () => {
    throw new Error("not-found");
  },
}));
vi.mock("@/db/client", () => ({ getDb: () => ({}) }));
vi.mock("@/db/agents", () => ({ getAgent: async () => (state.role ? { email: "a@x.com", role: state.role, scope: "all", pages: state.pages } : null) }));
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

const { getSessionUser, requireAdmin, requireAgent, requireUser } = await import("@/lib/auth/session");
const { editorRequest } = await import("@/app/team/content/load");

const user = { id: "1", email: "a@x.com", name: "A", emailVerified: true };
beforeEach(() => Object.assign(state, { session: { user }, path: "", role: null, pages: [], broken: false }));

describe("access", () => {
  it("sends a visitor without a session to sign in", async () => {
    state.session = null;
    await expect(requireUser("/tickets")).rejects.toThrow("redirect:/login?next=%2Ftickets");
  });
  it("brings a team member back to the page they asked for", async () => {
    state.session = null;
    await expect(requireAgent()).rejects.toThrow("redirect:/login?next=%2Fteam%2Finbox");
    state.path = "/team/customers?q=ann";
    await expect(requireAgent()).rejects.toThrow("redirect:/login?next=%2Fteam%2Fcustomers%3Fq%3Dann");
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
  it("keeps the admin pages from agents", async () => {
    state.role = "agent";
    await expect(requireAdmin()).rejects.toThrow("not-found");
    state.role = "admin";
    expect((await requireAdmin()).email).toBe("a@x.com");
  });
  it("opens an editor only to an agent who was given that page", async () => {
    Object.assign(state, { role: "agent", pages: ["changelog"] });
    const open = (page: "changelog" | "content") => editorRequest(page, Promise.resolve({ id: "new" }), Promise.resolve({}));
    expect((await open("changelog")).id).toBeNull();
    await expect(open("content")).rejects.toThrow("not-found");
    state.pages = ["content"];
    expect((await open("content")).id).toBeNull();
    await expect(open("changelog")).rejects.toThrow("not-found");
  });
});
