import { beforeEach, describe, expect, it, vi } from "vitest";

const state = { user: null as { id: string; email: string; name: string } | null, role: null as string | null };

vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => state.user, getSessionRole: async () => state.role }));

const { TicketsLink } = await import("@/components/tickets-link");

/** The address and the words of the link, or null when there is none. */
async function link() {
  const element = (await TicketsLink()) as { props: { href: string; children: string } } | null;
  return element && [element.props.href, element.props.children];
}

beforeEach(() => Object.assign(state, { user: { id: "1", email: "a@x.com", name: "A" }, role: null }));

describe("the last link of the main menu", () => {
  it("sends a visitor to the contact page", async () => {
    state.user = null;
    expect(await link()).toEqual(["/contact", "Contact us"]);
  });
  it("shows a customer their tickets", async () => expect(await link()).toEqual(["/tickets", "My tickets"]));
  it("shows an agent their tickets", async () => {
    state.role = "agent";
    expect(await link()).toEqual(["/tickets", "My tickets"]);
  });
  it("shows an admin neither", async () => {
    state.role = "admin";
    expect(await link()).toBeNull();
  });
});
