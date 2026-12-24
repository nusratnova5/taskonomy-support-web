import { readFileSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as team from "@/db/agent-tickets";
import { removeReply, replyAsMember } from "@/db/forum-changes";
import { agents, ticketMessages, ticketReads, tickets, users } from "@/db/schema";
import { removeMember, saveMember } from "@/db/team";
import * as mine from "@/db/tickets";
import { inboxPulse, markRead, ticketUnread } from "@/db/unread";
import { close, db, empty, setup } from "./helpers";

const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };
const bob = { id: "22222222-2222-4222-8222-222222222222", email: "bob@x.com", name: "Bob" };
const meId = "33333333-3333-4333-8333-333333333333";
const me = { email: "me@x.com", scope: "all" as const };
const mate = { email: "mate@x.com", scope: "all" as const };
const own = { email: "own@x.com", scope: "assigned" as const };

const make = async (who = ann, visibility: "private" | "public" = "private") =>
  (await mine.createTicket(db, who, { topicId: null, subject: "S", body: "B", priority: "normal", attachments: [], visibility })).id;
const newest = async () => (await db.select({ id: sql<number>`max(${ticketMessages.id})` }).from(ticketMessages))[0].id;
const count = async (who: typeof me | typeof own) => (await inboxPulse(db, who)).unread;
const open = async (id: number, who: typeof me | typeof own = me) => markRead(db, who, id, await newest());

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await db.insert(users).values([ann, bob, { id: meId, email: me.email, name: "Me" }]);
  await db.insert(agents).values([
    { email: me.email, role: "admin" },
    { email: mate.email, role: "agent" },
    { email: own.email, role: "agent", scope: "assigned" },
  ]);
});
afterAll(close);

describe("what counts as unread", () => {
  it("is a new ticket, until that person opens it", async () => {
    const id = await make();
    expect([await count(me), await count(mate)]).toEqual([1, 1]);
    await open(id);
    // Read by one is still unread for the other.
    expect([await ticketUnread(db, id, me), await ticketUnread(db, id, mate)]).toEqual([false, true]);
  });

  it("is a new customer or community reply", async () => {
    const id = await make(ann, "public");
    await open(id);
    await mine.replyAsCustomer(db, ann, id, "More", []);
    expect(await count(me)).toBe(1);
    await open(id);
    await replyAsMember(db, bob, id, "Me too", null);
    expect(await count(me)).toBe(1);
  });

  it("is not what the team writes, nor a removed reply", async () => {
    const id = await make(ann, "public");
    await open(id);
    await team.agentReply(db, { ...mate, name: "Mate" }, id, "Hi", []);
    await team.addNote(db, { ...mate, name: "Mate" }, id, "Note");
    expect(await count(me)).toBe(0);
    await replyAsMember(db, bob, id, "Spam", null);
    expect(await count(me)).toBe(1);
    await removeReply(db, { agent: mate }, await newest());
    expect(await count(me)).toBe(0);
  });

  it("is not a ticket you wrote yourself", async () => {
    await make({ id: meId, email: me.email, name: "Me" });
    expect([await count(me), await count(mate)]).toEqual([0, 1]);
  });

  it("lasts when a teammate solves the ticket", async () => {
    const id = await make();
    await team.updateTicket(db, mate, id, { status: "solved" });
    expect(await count(me)).toBe(1);
  });

  it("includes a contact form request, which has no account", async () => {
    await mine.createGuestTicket(db, { name: "Guest", email: "g@x.com", body: "Hello" });
    expect(await count(me)).toBe(1);
  });
});

describe("marking read", () => {
  it("never goes backwards, nor past the newest message", async () => {
    const id = await make();
    const first = await newest();
    await mine.replyAsCustomer(db, ann, id, "More", []);
    await markRead(db, me, id, 2_000_000_000);
    await markRead(db, me, id, first);
    expect(await ticketUnread(db, id, me)).toBe(false);
    await mine.replyAsCustomer(db, ann, id, "Even more", []);
    expect(await ticketUnread(db, id, me)).toBe(true);
  });

  it("covers only what was on screen", async () => {
    const id = await make();
    const first = await newest();
    await mine.replyAsCustomer(db, ann, id, "Arrived meanwhile", []);
    await markRead(db, me, id, first);
    expect(await ticketUnread(db, id, me)).toBe(true);
  });
});

it("tells an agent limited to their own tickets only about those", async () => {
  const id = await make();
  await make();
  expect(await count(own)).toBe(0);
  expect(await open(id, own)).toBe(false);
  expect(await db.$count(ticketReads)).toBe(0);
  await db.update(tickets).set({ assignee: own.email }).where(eq(tickets.id, id));
  expect(await count(own)).toBe(1);
  expect(await open(id, own)).toBe(true);
  expect(await count(own)).toBe(0);
});

it("starts a new teammate with nothing unread, and changing their role keeps their place", async () => {
  await make();
  const late = { email: "late@x.com", scope: "all" as const };
  await saveMember(db, me.email, late.email, "agent", "all");
  expect(await count(late)).toBe(0);
  await make();
  await saveMember(db, me.email, late.email, "admin");
  expect(await count(late)).toBe(1);
});

it("forgets what someone read once they leave the team", async () => {
  await open(await make(), mate);
  await removeMember(db, me.email, mate.email);
  expect(await db.$count(ticketReads)).toBe(0);
});

it("counts everything from before the launch as read", async () => {
  await make();
  // The migration's last step, as it runs on a database that already has tickets.
  await db.execute(sql.raw(readFileSync("drizzle/0013_unread_tickets.sql", "utf8").split("--> statement-breakpoint").at(-1)!));
  expect(await count(me)).toBe(0);
  await make();
  expect(await count(me)).toBe(1);
});

it("changes the stamp when there is something new to show, and only then", async () => {
  const stamp = async () => (await inboxPulse(db, me)).stamp;
  const seen = [await stamp()];
  const id = await make(ann, "public");
  seen.push(await stamp());
  await replyAsMember(db, bob, id, "Me too", null);
  seen.push(await stamp());
  await open(id);
  seen.push(await stamp());
  await team.updateTicket(db, mate, id, { status: "waiting" });
  seen.push(await stamp());
  expect(new Set(seen).size).toBe(seen.length);
  expect(await stamp()).toBe(seen.at(-1));
});
