import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import * as team from "@/db/agent-tickets";
import { ParentGone } from "@/db/conversation";
import { replyAsMember } from "@/db/forum-changes";
import { agents, tickets } from "@/db/schema";
import * as mine from "@/db/tickets";
import { ann, ask, block, bob, boss, cat, messages, nameless, people, removed, ticket } from "./forum-seed";
import { close, db, empty, setup } from "./helpers";

let id: number;

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await people();
  await db.insert(agents).values({ email: boss.email, role: "admin" });
  id = await ask("Export");
});
afterAll(close);

it("another customer's reply moves nothing in the queue", async () => {
  const before = new Date("2026-01-01T00:00:00Z");
  await db.update(tickets).set({ status: "waiting", updatedAt: before }).where(eq(tickets.id, id));
  expect(await replyAsMember(db, bob, id, "Same here", null)).toMatchObject({ id, status: "waiting", messageId: expect.any(Number) });
  expect(await ticket(id)).toMatchObject({ status: "waiting", updatedAt: before });
  expect((await messages(id))[1]).toMatchObject({ authorKind: "member", authorId: bob.id, authorName: "Bob Baker", body: "Same here", parentId: null });
});

it("does not reopen a solved ticket for another customer", async () => {
  const solvedAt = new Date();
  await db.update(tickets).set({ status: "solved", solvedAt }).where(eq(tickets.id, id));
  await replyAsMember(db, bob, id, "Thanks, this helped me too", null);
  expect(await ticket(id)).toMatchObject({ status: "solved", solvedAt });
});

it("the asker and the team move the status as before", async () => {
  expect(await team.agentReply(db, boss, id, "Try this", [], boss.id)).toMatchObject({ status: "waiting" });
  expect(await mine.replyAsCustomer(db, ann, id, "No luck", [])).toMatchObject({ status: "open" });
  expect((await messages(id)).map((m) => [m.authorKind, m.authorId])).toEqual([["customer", ann.id], ["agent", boss.id], ["customer", ann.id]]);
});

it("refuses a stranger on a private or closed ticket", async () => {
  const secret = await ask("Secret", "private");
  expect(await replyAsMember(db, bob, secret, "x", null)).toBeNull();
  expect(await messages(secret)).toHaveLength(1);
  await db.update(tickets).set({ status: "closed" }).where(eq(tickets.id, id));
  expect(await replyAsMember(db, bob, id, "x", null)).toBeNull();
  expect(await replyAsMember(db, bob, 999_999, "x", null)).toBeNull();
  expect(await messages(id)).toHaveLength(1);
});

it("refuses a stranger once the ticket turns private", async () => {
  await replyAsMember(db, bob, id, "first", null);
  await db.update(tickets).set({ visibility: "private" }).where(eq(tickets.id, id));
  expect(await replyAsMember(db, bob, id, "second", null)).toBeNull();
  expect(await messages(id)).toHaveLength(2);
});

it("refuses everyone's reply on a blocked person's ticket", async () => {
  await block(ann.id);
  expect(await replyAsMember(db, bob, id, "x", null)).toBeNull();
});

it("answers one reply, whoever writes", async () => {
  const first = (await replyAsMember(db, bob, id, "one", null))!.messageId;
  const second = (await team.agentReply(db, boss, id, "two", [], boss.id, first))!.messageId;
  const third = (await mine.replyAsCustomer(db, ann, id, "three", [], second))!.messageId;
  await replyAsMember(db, cat, id, "four", third);
  expect((await messages(id)).map((m) => m.parentId)).toEqual([null, null, first, second, third]);
});

it("treats the question as no parent", async () => {
  const [question] = await messages(id);
  await replyAsMember(db, bob, id, "x", question.id);
  expect((await messages(id))[1].parentId).toBeNull();
});

it("will not answer a note, a removed reply, a blocked person's or another ticket's", async () => {
  await team.addNote(db, boss, id, "secret note");
  const gone = (await replyAsMember(db, cat, id, "gone", null))!.messageId;
  const blocked = (await replyAsMember(db, bob, id, "blocked", null))!.messageId;
  const elsewhere = (await replyAsMember(db, cat, await ask("Other"), "elsewhere", null))!.messageId;
  await removed(gone);
  await block(bob.id);
  const note = (await messages(id)).find((m) => m.internal)!.id;
  const before = (await messages(id)).length;
  for (const parent of [note, gone, blocked, elsewhere, 999_999]) {
    await expect(replyAsMember(db, cat, id, "x", parent), String(parent)).rejects.toThrow(ParentGone);
    await expect(mine.replyAsCustomer(db, ann, id, "x", [], parent), String(parent)).rejects.toThrow(ParentGone);
    await expect(team.agentReply(db, boss, id, "x", [], boss.id, parent), String(parent)).rejects.toThrow(ParentGone);
  }
  expect(await messages(id)).toHaveLength(before);
});

it("never saves an email address as another customer's name", async () => {
  await replyAsMember(db, nameless, id, "x", null);
  expect((await messages(id))[1].authorName).toBe("Taskonomy user");
});

it("lets a visitor with a private link answer one reply", async () => {
  const guest = await mine.createGuestTicket(db, { name: "V", email: "v@x.com", body: "B" });
  const first = (await team.agentReply(db, boss, guest.id, "Hello", [], boss.id))!.messageId;
  expect(await mine.replyAsGuest(db, guest.token, "Hi", first)).toMatchObject({ status: "open" });
  expect((await messages(guest.id))[2]).toMatchObject({ parentId: first, authorId: null });
});
