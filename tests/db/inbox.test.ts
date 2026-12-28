import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as team from "@/db/agent-tickets";
import { customerTickets, listInbox, ticketActivity, viewCounts } from "@/db/inbox";
import { agents, auditLog, messageLikes, ticketMessages, tickets, topics, users } from "@/db/schema";
import { addTag } from "@/db/tags";
import * as mine from "@/db/tickets";
import { markRead } from "@/db/unread";
import { parseInbox, VIEWS, type InboxQuery } from "@/lib/tickets/inbox";
import { close, db, empty, setup } from "./helpers";

const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann Smith" };
const bob = { id: "22222222-2222-4222-8222-222222222222", email: "bob@x.com", name: "Bob" };
const ME = "me@x.com";
const me = { email: ME, scope: "all" as const };

const make = async (subject: string, over: Partial<typeof tickets.$inferInsert> = {}, who = ann, body = "Body") => {
  const { id } = await mine.createTicket(db, who, { topicId: null, subject, body, priority: "normal", attachments: [] });
  if (Object.keys(over).length) await db.update(tickets).set(over).where(eq(tickets.id, id));
  return id;
};
const list = async (params: Partial<InboxQuery> = {}) => (await listInbox(db, { ...parseInbox({}), ...params }, me)).rows.map((r) => r.subject);

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await db.insert(agents).values({ email: ME, role: "admin" });
});
afterAll(close);

const day = (n: number) => new Date(Date.UTC(2026, 0, n));

it("shows each view, with counts that match the list", async () => {
  await make("open-none", { updatedAt: day(1) });
  await make("open-mine", { assignee: ME, updatedAt: day(2) });
  await make("waiting-mine", { status: "waiting", assignee: ME, updatedAt: day(3) });
  await make("solved-mine", { status: "solved", assignee: ME, updatedAt: day(4) });
  await make("closed", { status: "closed", updatedAt: day(5) });
  expect(await list()).toEqual(["open-mine", "open-none"]);
  expect(await list({ view: "mine" })).toEqual(["waiting-mine", "open-mine"]);
  expect(await list({ view: "unassigned" })).toEqual(["open-none"]);
  expect(await list({ view: "waiting" })).toEqual(["waiting-mine"]);
  expect(await list({ view: "solved" })).toEqual(["solved-mine"]);
  expect(await list({ view: "closed" })).toEqual(["closed"]);
  expect(await list({ view: "all" })).toHaveLength(5);
  const counts = await viewCounts(db, me);
  for (const view of VIEWS) expect(counts[view], view).toBe((await list({ view })).length);
});

describe("search", () => {
  it("looks at number, subject, messages, notes, name and email", async () => {
    const first = await make("Invoices are wrong", {}, ann, "The total is doubled");
    await make("Timer stuck", {}, bob);
    await team.addNote(db, { ...me, name: "Me" }, first, "refund promised");
    for (const q of [`#${first}`, String(first), "invoices", "doubled", "refund", "smith", "ann@x"]) {
      expect(await list({ q }), q).toEqual(["Invoices are wrong"]);
    }
  });
  it("takes % and _ literally", async () => {
    await make("50% off a_b");
    await make("500 off axb");
    expect(await list({ q: "50%" })).toEqual(["50% off a_b"]);
    expect(await list({ q: "a_b" })).toEqual(["50% off a_b"]);
  });
});

it("narrows by every filter", async () => {
  const [topic] = await db.insert(topics).values({ slug: "s", title: "Finance", position: 0 }).returning();
  const a = await make("a", { priority: "urgent", topicId: topic.id, assignee: ME });
  await make("b");
  const tag = await addTag(db, me, [a], "billing");
  for (const filter of [{ priority: "urgent" }, { topicId: topic.id }, { assignee: ME }, { tagId: tag!.id }] as const) {
    expect(await list(filter)).toEqual(["a"]);
  }
  expect(await list({ assignee: "none" })).toEqual(["b"]);
  expect(await list({ view: "all", status: "solved" })).toEqual([]);
  const [row] = (await listInbox(db, { ...parseInbox({}), tagId: tag!.id }, me)).rows;
  expect(row).toMatchObject({ topic: "Finance", tags: [{ name: "billing" }] });
});

it("sorts by latest activity (the default), queue or newest", async () => {
  await make("low-old", { priority: "low", updatedAt: day(1), createdAt: day(1) });
  await make("normal-new", { updatedAt: day(3), createdAt: day(2) });
  await make("urgent", { priority: "urgent", updatedAt: day(2), createdAt: day(3) });
  await make("normal-old", { updatedAt: day(2), createdAt: day(4) });
  expect(await list()).toEqual(["normal-new", "normal-old", "urgent", "low-old"]);
  expect(await list({ sort: "queue" })).toEqual(["urgent", "normal-old", "normal-new", "low-old"]);
  expect((await list({ sort: "newest" }))[0]).toBe("normal-old");
});

it("shows 50 at a time", async () => {
  await db.insert(tickets).values(Array.from({ length: 51 }, (_, i) => ({ requesterEmail: "a@x.com", subject: `t${i}` })));
  const first = await listInbox(db, parseInbox({}), me);
  expect([first.rows.length, first.more]).toEqual([50, true]);
  const second = await listInbox(db, parseInbox({ page: "2" }), me);
  expect([second.rows.length, second.more]).toEqual([51, false]);
});

it("lists the customer's other tickets and the ticket's own history", async () => {
  const first = await make("first");
  const second = await make("second");
  await make("bobs", {}, bob);
  expect((await customerTickets(db, ann.email, second, me)).map((t) => t.id)).toEqual([first]);
  await db.insert(auditLog).values([
    { actor: ME, action: "ticket: note", target: String(first) },
    { actor: ME, action: "edit guide", target: String(first) },
    { actor: ME, action: "ticket: note", target: String(second) },
  ]);
  expect((await ticketActivity(db, first)).map((r) => r.action)).toEqual(["ticket: note"]);
});

it("previews the latest message, a team note included", async () => {
  const id = await make("a", {}, ann, "first words");
  const preview = async () => (await listInbox(db, parseInbox({}), me)).rows[0].preview;
  expect(await preview()).toBe("first words");
  await team.addNote(db, { ...me, name: "Me" }, id, "checked the ledger");
  expect(await preview()).toBe("checked the ledger");
  await mine.replyAsCustomer(db, ann, id, "x".repeat(500), []);
  expect(await preview()).toHaveLength(160);
});

it("filters public and private, and marks each", async () => {
  await make("public one", { visibility: "public" });
  await make("private one");
  expect(await list({ visibility: "public" })).toEqual(["public one"]);
  expect(await list({ visibility: "private" })).toEqual(["private one"]);
  expect((await listInbox(db, parseInbox({}), me)).rows.map((r) => r.visibility).sort()).toEqual(["private", "public"]);
});

it("leaves a removed reply out of the preview, but not out of the ticket", async () => {
  const id = await make("Export", { visibility: "public" });
  await db.insert(ticketMessages).values({ ticketId: id, authorKind: "member", authorName: "Bob", body: "spam", removedAt: new Date() });
  expect((await listInbox(db, parseInbox({}), me)).rows[0].preview).toBe("Body");
  expect((await team.getTicket(db, id, me))!.messages.map((m) => [m.body, Boolean(m.removedAt)])).toEqual([["Body", false], ["spam", true]]);
});

it("counts likes on each message, without blocked people's", async () => {
  const id = await make("Export", { visibility: "public" });
  await db.insert(users).values([ann, { ...bob, blockedAt: new Date() }]);
  const saved = (await team.agentReply(db, { ...me, name: "Me" }, id, "Try this", []))!;
  await db.insert(messageLikes).values([ann, bob].map((who) => ({ messageId: saved.messageId, userId: who.id })));
  expect((await team.getTicket(db, id, me))!.messages.map((m) => m.likes)).toEqual([0, 1]);
});

it("marks what this person has not read, and keeps the open ticket in the unread list", async () => {
  const read = await make("read");
  const fresh = await make("fresh");
  await markRead(db, me, read, 2_000_000_000);
  const rows = async (openId?: number) => (await listInbox(db, parseInbox({ view: "unread" }), me, openId)).rows.map((r) => [r.subject, r.unread]);
  expect(await rows()).toEqual([["fresh", true]]);
  expect(await rows(read)).toEqual([["fresh", true], ["read", false]]);
  expect((await viewCounts(db, me)).unread).toBe(1);
  expect((await listInbox(db, parseInbox({}), me)).rows.map((r) => [r.id, r.unread])).toEqual([[fresh, true], [read, false]]);
});
