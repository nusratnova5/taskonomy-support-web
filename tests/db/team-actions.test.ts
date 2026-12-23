import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as team from "@/db/agent-tickets";
import { agents, auditLog } from "@/db/schema";
import * as mine from "@/db/tickets";
import { close, db, empty, setup } from "./helpers";

const state = { allowed: true, scope: "all" as "all" | "assigned" };
const told = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/mail/notify", () => ({ tellCustomer: told, tellTeam: told, tellReply: told }));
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
});
