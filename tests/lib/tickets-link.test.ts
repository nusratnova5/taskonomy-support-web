import { beforeEach, describe, expect, it, vi } from "vitest";

const state = { user: null as { id: string; email: string; name: string } | null, role: null as string | null };

vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => state.user, getSessionRole: async () => state.role }));

const { HelpLink, TicketsLink } = await import("@/components/tickets-link");

/** The address and the words of the link, or null when there is none. */
async function link() {
  const element = (await TicketsLink()) as { props: { href: string; children: string } } | null;
  return element && [element.props.href, element.props.children];
}

beforeEach(() => Object.assign(state, { user: { id: "1", email: "a@x.com", name: "A" }, role: null }));

describe("the link beside the way back to the team area", () => {
  it("shows a visitor nothing, as they have no tickets", async () => {
    state.user = null;
    expect(await link()).toBeNull();
  });
  it("leaves a customer's tickets to the account menu", async () => expect(await link()).toBeNull());
  it("shows an agent their tickets", async () => {
    state.role = "agent";
    expect(await link()).toEqual(["/tickets", "My tickets"]);
  });
  it("shows an admin nothing", async () => {
    state.role = "admin";
    expect(await link()).toBeNull();
  });
});

describe("Contact us", () => {
  it("is there for visitors and customers", async () => {
    expect(await HelpLink({})).not.toBeNull();
    state.user = null;
    expect(await HelpLink({})).not.toBeNull();
  });
  it.each(["agent", "admin"])("is not there for an %s, who gives the help", async (role) => {
    state.role = role;
    expect(await HelpLink({})).toBeNull();
  });
});
