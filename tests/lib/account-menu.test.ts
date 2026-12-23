import { beforeEach, describe, expect, it, vi } from "vitest";

const state = { user: null as { id: string; email: string; name: string } | null, role: null as string | null };

vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => state.user, getSessionRole: async () => state.role }));
vi.mock("@/lib/auth/actions", () => ({ signOut: async () => {} }));

const { AccountMenu } = await import("@/components/account-menu");

/** Every link address in the returned elements. */
function links(node: unknown): string[] {
  if (Array.isArray(node)) return node.flatMap(links);
  if (!node || typeof node !== "object") return [];
  const { href, children } = (node as { props: { href?: string; children?: unknown } }).props;
  return [...(href ? [href] : []), ...links(children)];
}
const menu = async () => links(await AccountMenu());

beforeEach(() => Object.assign(state, { user: { id: "1", email: "a@x.com", name: "A" }, role: null }));

describe("account menu", () => {
  it("offers the team area to team members", async () => {
    state.role = "admin";
    expect(await menu()).toContain("/team/inbox");
  });
  it("does not offer it to customers", async () => expect(await menu()).not.toContain("/team/inbox"));
  it("does not repeat My tickets, which is in the main menu", async () => expect(await menu()).toEqual(["/account"]));
  it("offers only sign-in to visitors", async () => {
    state.user = null;
    expect(await menu()).toEqual(["/login"]);
  });
});
