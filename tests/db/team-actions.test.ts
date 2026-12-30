import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as team from "@/db/agent-tickets";
import { replyAsMember } from "@/db/forum-changes";
import { eq } from "drizzle-orm";
import { agents, auditLog, users } from "@/db/schema";
import * as mine from "@/db/tickets";
import { ticketUnread } from "@/db/unread";
import { close, db, empty, join, setup } from "./helpers";

const state = { allowed: true, scope: "all" as "all" | "assigned" };
const told = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/mail/notify", () => ({ tellCustomer: told, tellTeam: told, tellReply: told, tellAssignee: told, tellPreviousAssignee: told }));
vi.mock("@/lib/auth/session", () => ({
  requireAgent: async () => {
    if (!state.allowed) throw new Error("not-found");
    return { id: "33333333-3333-4333-8333-333333333333", email: "agent@x.com", name: "Agent", role: "agent", scope: state.scope };
  },
  // Same as the real one: only agents who may open every ticket get past.
  requirePage: async () => {
    if (!state.allowed || state.scope !== "all") throw new Error("not-found");
    return { id: "33333333-3333-4333-8333-333333333333", email: "agent@x.com", name: "Agent", role: "agent", scope: state.scope };
  },
}));

const actions = await import("@/app/team/actions");
const full = { email: "agent@x.com", scope: "all" as const };
const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };
let id: number;

beforeAll(setup);
beforeEach(async () => {
  await empty();
  state.allowed = true;
  state.scope = "all";
  told.mockClear();
  await db.insert(agents).values({ email: "agent@x.com", role: "agent" });
  await join("agent@x.com");
  id = (await mine.createTicket(db, ann, { topicId: null, subject: "S", body: "B", priority: "normal", attachments: [] })).id;
});
afterAll(close);

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

it("refuses anyone who is not on the team", async () => {
  state.allowed = false;
  await expect(actions.sendAgentReply({}, form({ id: String(id), body: "x" }))).rejects.toThrow("not-found");
  await expect(actions.changeTicket({}, form({ id: String(id), field: "status", value: "solved", seen: "open" }))).rejects.toThrow("not-found");
  await expect(actions.addSavedReply({}, form({ title: "t", body: "b" }))).rejects.toThrow("not-found");
  await expect(actions.removeSavedReply(form({ id: "1" }))).rejects.toThrow("not-found");
  expect((await team.getTicket(db, id, full))?.messages).toHaveLength(1);
});

it("emails the customer for a reply, never for a note", async () => {
  expect(await actions.sendAgentReply({}, form({ id: String(id), body: "note", internal: "on" }))).toEqual({ sent: 1 });
  expect(told).not.toHaveBeenCalled();
  await actions.sendAgentReply({}, form({ id: String(id), body: "hello" }));
  expect(told).toHaveBeenCalledWith(expect.objectContaining({ id, messageId: expect.any(Number) }), "agent");
});

it("emails once when solved", async () => {
  const solve = (seen: string) => actions.changeTicket({}, form({ id: String(id), field: "status", value: "solved", seen }));
  await solve("open");
  await solve("solved");
  expect(told).toHaveBeenCalledTimes(1);
  expect(await db.select().from(auditLog)).toHaveLength(1);
});

describe("an agent limited to their own tickets", () => {
  const change = (field: string, value: string, seen: string) => actions.changeTicket({}, form({ id: String(id), field, value, seen }));

  it("cannot reply, note, change or tag a ticket that is not theirs", async () => {
    state.scope = "assigned";
    expect(await actions.sendAgentReply({}, form({ id: String(id), body: "hello" }))).toHaveProperty("error");
    expect(await actions.sendAgentReply({}, form({ id: String(id), body: "note", internal: "on" }))).toHaveProperty("error");
    expect(await change("status", "solved", "open")).toHaveProperty("error");
    expect(await actions.bulkChange({}, form({ id: String(id), field: "addTag", value: "x" }))).toMatchObject({ message: "Changed 0 tickets." });
    expect(await actions.bulkChange({}, form({ id: String(id), field: "status", value: "solved" }))).toMatchObject({ message: "Changed 0 tickets." });
    state.scope = "all";
    const ticket = await team.getTicket(db, id, full);
    expect(ticket).toMatchObject({ status: "open", assignee: null });
    expect(ticket?.messages).toHaveLength(1);
    expect(told).not.toHaveBeenCalled();
  });

  it("cannot touch saved replies", async () => {
    state.scope = "assigned";
    await expect(actions.addSavedReply({}, form({ title: "t", body: "b" }))).rejects.toThrow("not-found");
    await expect(actions.removeSavedReply(form({ id: "1" }))).rejects.toThrow("not-found");
  });

  it("cannot take a ticket by assigning it to themselves", async () => {
    state.scope = "assigned";
    expect(await change("assignee", "agent@x.com", "")).toHaveProperty("error");
    expect(await actions.bulkChange({}, form({ id: String(id), field: "assignee", value: "agent@x.com" }))).toMatchObject({ message: "Changed 0 tickets." });
    state.scope = "all";
    expect((await team.getTicket(db, id, full))?.assignee).toBeNull();
  });

  it("works on a ticket assigned to them", async () => {
    await team.updateTicket(db, full, id, { assignee: "agent@x.com" });
    state.scope = "assigned";
    expect(await actions.sendAgentReply({}, form({ id: String(id), body: "hello" }))).toEqual({ sent: 1 });
    expect(await change("status", "solved", "waiting")).toEqual({ sent: 1 });
  });

  it("goes back to the list after giving away the open ticket, which they can no longer open", async () => {
    const assignee = async () => (await team.getTicket(db, id, full))?.assignee;
    await db.insert(agents).values({ email: "boss@x.com", role: "admin" });
    await join("boss@x.com");
    await team.updateTicket(db, full, id, { assignee: "agent@x.com" });
    state.scope = "assigned";
    expect(await change("assignee", "agent@x.com", "agent@x.com")).toEqual({ sent: 1 });
    await expect(change("assignee", "boss@x.com", "agent@x.com")).rejects.toThrow(/^redirect:\/team\/inbox$/);
    expect(await assignee()).toBe("boss@x.com");

    const bulk = (extra = {}) => actions.bulkChange({}, form({ id: String(id), field: "assignee", value: "", ...extra }));
    await team.updateTicket(db, full, id, { assignee: "agent@x.com" });
    expect(await bulk()).toMatchObject({ message: "Changed 1 ticket." });
    await team.updateTicket(db, full, id, { assignee: "agent@x.com" });
    await expect(bulk({ open: String(id) })).rejects.toThrow(/^redirect:\/team\/inbox$/);
    expect(await assignee()).toBeNull();
  });

  it("stays on the ticket when they may open every ticket", async () => {
    await team.updateTicket(db, full, id, { assignee: "agent@x.com" });
    expect(await change("assignee", "", "agent@x.com")).toEqual({ sent: 1 });
  });
});

describe("public tickets", () => {
  const bob = { id: "22222222-2222-4222-8222-222222222222", email: "bob@x.com", name: "Bob" };
  let open: number;
  let reply: number;
  const thread = async () => (await team.getTicket(db, open, full))!;
  beforeEach(async () => {
    await db.insert(users).values([ann, bob]);
    open = (await mine.createTicket(db, ann, { topicId: null, subject: "S", body: "B", priority: "normal", attachments: [], visibility: "public" })).id;
    reply = (await replyAsMember(db, bob, open, "Me too", null))!.messageId;
  });

  it("answers one message", async () => {
    expect(await actions.sendAgentReply({}, form({ id: String(open), body: "Fixed", parentId: String(reply) }))).toEqual({ sent: 1 });
    expect((await thread()).messages.at(-1)).toMatchObject({ body: "Fixed", parentId: reply });
  });

  it("a note never becomes a reply to someone", async () => {
    await actions.sendAgentReply({}, form({ id: String(open), body: "note", internal: "on", parentId: String(reply) }));
    expect((await thread()).messages.at(-1)).toMatchObject({ internal: true, parentId: null });
  });

  it("removes a customer's reply, and then nobody can answer it", async () => {
    expect(await actions.removeCustomerReply({}, form({ messageId: String(reply) }))).toEqual({ sent: 1 });
    expect((await thread()).messages.at(-1)!.removedAt).not.toBeNull();
    expect(await actions.removeCustomerReply({}, form({ messageId: String(reply) }))).toHaveProperty("error");
    expect(await actions.sendAgentReply({}, form({ id: String(open), body: "x", parentId: String(reply) }))).toEqual({ error: "The reply you are answering is no longer there." });
  });

  it("makes a ticket private", async () => {
    expect(await actions.makeTicketPrivate({}, form({ id: String(open) }))).toEqual({ sent: 1 });
    expect(await thread()).toMatchObject({ visibility: "private" });
    expect(await actions.makeTicketPrivate({}, form({ id: String(open) }))).toHaveProperty("error");
  });

  it("is only for the team, and only for tickets they may open", async () => {
    state.scope = "assigned";
    expect(await actions.removeCustomerReply({}, form({ messageId: String(reply) }))).toHaveProperty("error");
    expect(await actions.makeTicketPrivate({}, form({ id: String(open) }))).toHaveProperty("error");
    state.allowed = false;
    await expect(actions.removeCustomerReply({}, form({ messageId: String(reply) }))).rejects.toThrow("not-found");
    await expect(actions.makeTicketPrivate({}, form({ id: String(open) }))).rejects.toThrow("not-found");
    expect(await thread()).toMatchObject({ visibility: "public" });
  });
});

it("marks a ticket read only for the team, and only one they may open", async () => {
  state.allowed = false;
  await expect(actions.markTicketRead(id, 1)).rejects.toThrow("not-found");
  state.allowed = true;
  state.scope = "assigned";
  await actions.markTicketRead(id, 1);
  await actions.markTicketRead(-1, Number.NaN);
  expect(await ticketUnread(db, id, full)).toBe(true);
  state.scope = "all";
  await actions.markTicketRead(id, 1);
  expect(await ticketUnread(db, id, full)).toBe(false);
});

it("tells the new assignee, in single and bulk changes, and not when the ticket is given to the person changing it", async () => {
  const change = (field: string, value: string, seen: string) => actions.changeTicket({}, form({ id: String(id), field, value, seen }));
  await db.insert(agents).values({ email: "dee@x.com", role: "agent" });
  await join("dee@x.com");
  expect(await change("assignee", "dee@x.com", "")).toEqual({ sent: 1 });
  expect(told).toHaveBeenCalledWith(expect.objectContaining({ id, assignee: "dee@x.com" }), "agent@x.com");
  told.mockClear();
  await change("priority", "high", "normal");
  expect(told).not.toHaveBeenCalled();
  await actions.bulkChange({}, form({ id: String(id), field: "assignee", value: "agent@x.com" }));
  expect(told).toHaveBeenCalledWith(expect.objectContaining({ id, assignee: "agent@x.com" }), "agent@x.com");
});

it("tells the customer when a ticket is reopened or closed, and the one who had it when it moves", async () => {
  const change = (field: string, value: string, seen: string) => actions.changeTicket({}, form({ id: String(id), field, value, seen }));
  const customerEvents = () => told.mock.calls.filter(([first]) => typeof first === "string").map(([event]) => event);
  const movedFrom = () => told.mock.calls.filter((call) => call.length === 3 && call[1]).map((call) => call[1]);
  await db.insert(agents).values({ email: "dee@x.com", role: "agent" });
  await join("dee@x.com");
  await change("status", "solved", "open");
  await change("status", "open", "solved");
  await change("status", "closed", "open");
  await change("status", "waiting", "closed");
  expect(customerEvents()).toEqual(["solved", "reopened", "closed", "reopened"]);

  told.mockClear();
  await change("assignee", "dee@x.com", "");
  expect(movedFrom()).toEqual([]);
  await actions.bulkChange({}, form({ id: String(id), field: "assignee", value: "agent@x.com" }));
  expect(movedFrom()).toEqual(["dee@x.com"]);
  told.mockClear();
  await change("priority", "urgent", "normal");
  expect(movedFrom()).toEqual([]);
});

it("lists someone as not signed up until their account is confirmed, and keeps them out of assignment", async () => {
  const { listAgents } = await import("@/db/agent-tickets");
  const { listTeam, saveMember, hasAccount } = await import("@/db/team");
  const joined = async () => (await listTeam(db)).find((m) => m.email === "new@x.com")?.joined;
  await db.insert(agents).values({ email: "new@x.com", role: "agent" });
  expect(await joined()).toBe(false);
  expect((await listAgents(db)).map((a) => a.email)).not.toContain("new@x.com");
  await db.insert(users).values({ email: "new@x.com", emailVerified: false });
  expect(await hasAccount(db, "new@x.com")).toBe(false);
  expect(await joined()).toBe(false);
  await db.update(users).set({ emailVerified: true }).where(eq(users.email, "new@x.com"));
  expect(await hasAccount(db, "NEW@x.com")).toBe(true);
  expect(await joined()).toBe(true);
  expect((await listAgents(db)).map((a) => a.email)).toContain("new@x.com");
  expect(await saveMember(db, "agent@x.com", "fresh@x.com", "agent")).toEqual({ ok: true, created: true, joined: false });
  expect(await saveMember(db, "agent@x.com", "fresh@x.com", "agent")).toMatchObject({ created: false });
});
