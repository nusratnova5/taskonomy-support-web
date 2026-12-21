import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import * as team from "@/db/agent-tickets";
import { hit } from "@/db/rate-limit";
import { tickets } from "@/db/schema";
import * as mine from "@/db/tickets";
import { close, db, empty, setup } from "./helpers";

const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };
const bob = { id: "22222222-2222-4222-8222-222222222222", email: "bob@x.com", name: "Bob" };
const agent = { email: "agent@x.com", name: "Agent" };
const input = { topicId: null, subject: "Clock will not sync", body: "Help", priority: "normal" as const, workspace: null, attachments: [] };

beforeAll(setup);
beforeEach(empty);
afterAll(close);

const open = async () => (await mine.createTicket(db, ann, input)).id;

it("keeps each customer to their own tickets", async () => {
  const id = await open();
  expect((await mine.getMyTicket(db, ann.id, id))?.subject).toBe(input.subject);
  expect(await mine.getMyTicket(db, bob.id, id)).toBeNull();
  expect(await mine.listMyTickets(db, bob.id)).toEqual([]);
  expect(await mine.replyAsCustomer(db, bob, id, "hi", [])).toBeNull();
  expect(await mine.closeMyTicket(db, bob.id, id)).toBe(false);
  expect(await mine.rateMyTicket(db, bob.id, id, 5, "")).toBe(false);
});

it("never shows an internal note to the customer", async () => {
  const id = await open();
  await team.addNote(db, agent, id, "secret note");
  expect((await mine.getMyTicket(db, ann.id, id))?.messages.map((m) => m.body)).toEqual(["Help"]);
  expect((await team.getTicket(db, id))?.messages).toHaveLength(2);
  expect((await team.getTicket(db, id))?.status).toBe("open");
});

it("moves through a whole conversation", async () => {
  const id = await open();
  await team.agentReply(db, agent, id, "Try this", []);
  expect((await mine.getMyTicket(db, ann.id, id))?.status).toBe("waiting");
  await mine.replyAsCustomer(db, ann, id, "Still broken", []);
  expect((await team.getTicket(db, id))?.status).toBe("open");
  await team.updateTicket(db, agent.email, id, { status: "solved", priority: "urgent", assignee: null });
  expect(await mine.rateMyTicket(db, ann.id, id, 5, "Thanks")).toBe(true);
  expect(await mine.closeMyTicket(db, ann.id, id)).toBe(true);
  expect(await mine.replyAsCustomer(db, ann, id, "one more", [])).toBeNull();
});

it("closes solved tickets after seven days, not before", async () => {
  const id = await open();
  await team.updateTicket(db, agent.email, id, { status: "solved", priority: "normal", assignee: null });
  const day = 24 * 60 * 60 * 1000;
  await mine.closeStale(db, new Date(Date.now() + 6 * day));
  expect((await team.getTicket(db, id))?.status).toBe("solved");
  await mine.closeStale(db, new Date(Date.now() + 8 * day));
  const [row] = await db.select().from(tickets).where(eq(tickets.id, id));
  expect(row.status).toBe("closed");
});

it("lets a visitor follow their request only through the link", async () => {
  const { id, token } = await mine.createGuestTicket(db, { name: "Cat", email: "Cat@x.com", body: "Locked out" });
  expect((await mine.getGuestTicket(db, token))?.id).toBe(id);
  expect(await mine.getGuestTicket(db, "wrong")).toBeNull();
  expect(await mine.getGuestTicket(db, token, new Date(Date.now() + 31 * 86_400_000))).toBeNull();
  expect((await mine.replyAsGuest(db, token, "Any news?"))?.id).toBe(id);
  expect(await mine.replyAsGuest(db, "wrong", "x")).toBeNull();
});

it("filters the team queue", async () => {
  await open();
  const { id } = await mine.createTicket(db, bob, { ...input, priority: "urgent", workspace: { name: "B", plan: "Growth", role: "owner" } });
  expect((await team.queue(db, {})).map((t) => t.id)[0]).toBe(id);
  expect(await team.queue(db, { plan: "Growth" })).toHaveLength(1);
  expect(await team.queue(db, { assignee: "none", priority: "normal" })).toHaveLength(1);
  expect(await team.queue(db, { status: "solved" })).toHaveLength(0);
});

it("stops after the limit, per key", async () => {
  const results = [];
  for (let i = 0; i < 3; i++) results.push(await hit(db, "a", 2, 60_000));
  expect(results).toEqual([true, true, false]);
  expect(await hit(db, "b", 2, 60_000)).toBe(true);
});

it("refuses a team change made from an out-of-date page", async () => {
  const id = await open();
  await team.agentReply(db, agent, id, "Try this", []);
  const seen = { status: "waiting" as const, priority: "normal" as const, assignee: null };
  await mine.replyAsCustomer(db, ann, id, "Still broken", []);
  expect(await team.updateTicket(db, agent.email, id, { ...seen, priority: "urgent" }, seen)).toEqual({ stale: true });
  expect((await team.getTicket(db, id))?.status).toBe("open");
});

it("gives a re-solved ticket a fresh seven days", async () => {
  const id = await open();
  await db.update(tickets).set({ status: "closed", solvedAt: new Date(2000, 0, 1) }).where(eq(tickets.id, id));
  await team.updateTicket(db, agent.email, id, { status: "solved", priority: "normal", assignee: null });
  await mine.closeStale(db);
  expect((await team.getTicket(db, id))?.status).toBe("solved");
});

it("saves nothing if a file it should carry has gone", async () => {
  const id = await open();
  const gone = "99999999-9999-4999-8999-999999999999";
  await expect(mine.replyAsCustomer(db, ann, id, "see file", [gone])).rejects.toThrow("Attach the files again");
  expect((await team.getTicket(db, id))?.messages).toHaveLength(1);
});

it("keeps the solve date when a finished ticket is edited", async () => {
  const id = await open();
  const set = (status: "solved" | "closed" | "open", priority: "normal" | "low" = "normal") =>
    team.updateTicket(db, agent.email, id, { status, priority, assignee: null });
  await set("solved");
  const solvedAt = (await team.getTicket(db, id))!.solvedAt;
  expect(solvedAt).not.toBeNull();
  await set("closed");
  await set("closed", "low");
  expect((await team.getTicket(db, id))!.solvedAt).toEqual(solvedAt);
  await set("open");
  expect((await team.getTicket(db, id))!.solvedAt).toBeNull();
});
