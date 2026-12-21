import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import * as team from "@/db/agent-tickets";
import { agents, auditLog } from "@/db/schema";
import * as mine from "@/db/tickets";
import { close, db, empty, setup } from "./helpers";

const state = { allowed: true };
const told = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/mail/notify", () => ({ tellCustomer: told, tellTeam: told }));
vi.mock("@/lib/auth/session", () => ({
  requireAgent: async () => {
    if (!state.allowed) throw new Error("not-found");
    return { id: "33333333-3333-4333-8333-333333333333", email: "agent@x.com", name: "Agent", role: "agent" };
  },
}));

const actions = await import("@/app/admin/actions");
const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };
let id: number;

beforeAll(setup);
beforeEach(async () => {
  await empty();
  state.allowed = true;
  told.mockClear();
  id = (await mine.createTicket(db, ann, { topicId: null, subject: "S", body: "B", priority: "normal", workspace: null, attachments: [] })).id;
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
  await expect(actions.changeTicket({}, form({ id: String(id), status: "solved", priority: "low", assignee: "" }))).rejects.toThrow("not-found");
  await expect(actions.addSavedReply({}, form({ title: "t", body: "b" }))).rejects.toThrow("not-found");
  await expect(actions.removeSavedReply(form({ id: "1" }))).rejects.toThrow("not-found");
  expect((await team.getTicket(db, id))?.messages).toHaveLength(1);
});

it("emails the customer for a reply, never for a note", async () => {
  expect(await actions.sendAgentReply({}, form({ id: String(id), body: "note", internal: "on" }))).toEqual({ sent: 1 });
  expect(told).not.toHaveBeenCalled();
  await actions.sendAgentReply({}, form({ id: String(id), body: "hello" }));
  expect(told).toHaveBeenCalledWith("replied", expect.objectContaining({ id }));
});

it("emails once when solved, and only assigns real team members", async () => {
  await db.insert(agents).values({ email: "agent@x.com", role: "agent" });
  const values = { id: String(id), status: "solved", priority: "normal", assignee: "agent@x.com", seenStatus: "open", seenPriority: "normal", seenAssignee: "" };
  expect(await actions.changeTicket({}, form({ ...values, assignee: "stranger@x.com" }))).toHaveProperty("error");
  await actions.changeTicket({}, form(values));
  await actions.changeTicket({}, form({ ...values, seenStatus: "solved", seenAssignee: "agent@x.com" }));
  expect(told).toHaveBeenCalledTimes(1);
  expect((await db.select().from(auditLog)).length).toBe(2);
});
