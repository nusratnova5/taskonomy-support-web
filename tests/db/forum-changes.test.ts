import { and, eq, like } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import * as team from "@/db/agent-tickets";
import { fileFor } from "@/db/attachments";
import { ParentGone } from "@/db/conversation";
import { forumPaths, getForumTicket, listForum } from "@/db/forum";
import { makePrivate, makePublic, removeReply, replyAsMember, setLike, solveMyTicket } from "@/db/forum-changes";
import { agents, attachments, auditLog, ticketMessages, tickets, users } from "@/db/schema";
import * as mine from "@/db/tickets";
import { parseForum } from "@/lib/forum/query";
import { describeActivity } from "@/lib/tickets/display";
import { ann, ask, block, bob, boss, cat, messages, people, ticket } from "./forum-seed";
import { close, db, empty, setup } from "./helpers";

const dee = { email: "dee@x.com", scope: "assigned" as const, name: "Dee" };
const as = (who: typeof ann) => ({ userId: who.id, email: who.email });
let id: number;
let question: number;
let bobs: number;
let teams: number;

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await people();
  await db.insert(users).values({ id: boss.id, email: boss.email, name: boss.name });
  await db.insert(agents).values([{ email: boss.email, role: "admin" }, { email: dee.email, role: "agent", scope: "assigned" }]);
  id = await ask("Export");
  question = (await messages(id))[0].id;
  bobs = (await replyAsMember(db, bob, id, "bob's", null))!.messageId;
  teams = (await team.agentReply(db, boss, id, "team's", [], boss.id))!.messageId;
});
afterAll(close);

const audits = () => db.select().from(auditLog).where(and(like(auditLog.action, "ticket: %"), eq(auditLog.target, String(id)))).orderBy(auditLog.id);
const isRemoved = async (messageId: number) => Boolean((await db.select().from(ticketMessages).where(eq(ticketMessages.id, messageId)))[0].removedAt);

it("likes once however often it is pressed, and unlikes", async () => {
  await Promise.all([setLike(db, cat.id, bobs, true), setLike(db, cat.id, bobs, true)]);
  expect(await setLike(db, cat.id, bobs, true)).toEqual({ likes: 1, liked: true });
  expect(await setLike(db, ann.id, bobs, true)).toEqual({ likes: 2, liked: true });
  expect(await setLike(db, cat.id, bobs, false)).toEqual({ likes: 1, liked: false });
  expect(await setLike(db, cat.id, bobs, false)).toEqual({ likes: 1, liked: false });
  expect(await setLike(db, boss.id, bobs, true)).toEqual({ likes: 2, liked: true });
});

it("cannot like one's own, the question, a note, a removed reply or anything private", async () => {
  await team.addNote(db, boss, id, "note");
  const note = (await messages(id)).find((m) => m.internal)!.id;
  const gone = (await replyAsMember(db, ann, id, "gone", null))!.messageId;
  await removeReply(db, { agent: boss }, gone);
  const secret = await ask("Secret", "private");
  const hidden = (await team.agentReply(db, boss, secret, "x", [], boss.id))!.messageId;
  expect(await setLike(db, bob.id, bobs, true)).toBeNull();
  for (const message of [question, note, gone, hidden, 999_999]) expect(await setLike(db, cat.id, message, true), String(message)).toBeNull();
});

it("likes a reply on a closed ticket", async () => {
  await db.update(tickets).set({ status: "closed" }).where(eq(tickets.id, id));
  expect(await setLike(db, cat.id, teams, true)).toEqual({ likes: 1, liked: true });
});

it("does not count a blocked person's like until they are unblocked", async () => {
  await setLike(db, cat.id, bobs, true);
  await block(cat.id);
  expect(await setLike(db, ann.id, bobs, true)).toEqual({ likes: 1, liked: true });
  await block(cat.id, null);
  expect(await setLike(db, ann.id, bobs, true)).toEqual({ likes: 2, liked: true });
});

it("a like changes neither the ticket nor its place on the forum", async () => {
  await ask("Newer");
  const before = await ticket(id);
  await setLike(db, cat.id, bobs, true);
  expect(await ticket(id)).toEqual(before);
  expect((await listForum(db, parseForum({}))).rows.map((r) => r.subject)).toEqual(["Newer", "Export"]);
});

it("lets people remove only their own reply", async () => {
  expect(await removeReply(db, as(cat), bobs)).toBe(false);
  expect(await removeReply(db, as(ann), bobs)).toBe(false);
  expect(await removeReply(db, as(ann), question)).toBe(false);
  expect(await isRemoved(bobs)).toBe(false);
  expect(await removeReply(db, as(bob), bobs)).toBe(true);
  expect(await removeReply(db, as(bob), bobs)).toBe(false);
  expect(await isRemoved(bobs)).toBe(true);
  expect(await ticket(id)).toMatchObject({ status: "waiting" });
});

it("lets the team remove any customer's reply, not the question or the team's own", async () => {
  const anns = (await mine.replyAsCustomer(db, ann, id, "ann's", []))!.messageId;
  expect(await removeReply(db, { agent: boss }, question)).toBe(false);
  expect(await removeReply(db, { agent: boss }, teams)).toBe(false);
  // Also not by writing to their own account's reply as a customer would.
  expect(await removeReply(db, { userId: boss.id, email: boss.email }, teams)).toBe(false);
  expect(await removeReply(db, { agent: boss }, bobs)).toBe(true);
  expect(await removeReply(db, { agent: boss }, anns)).toBe(true);
});

it("limits an assigned-only agent to their own tickets", async () => {
  expect(await removeReply(db, { agent: dee }, bobs)).toBe(false);
  expect(await makePrivate(db, { agent: dee }, id)).toBe(false);
  await db.update(tickets).set({ assignee: dee.email }).where(eq(tickets.id, id));
  expect(await removeReply(db, { agent: dee }, bobs)).toBe(true);
  expect(await makePrivate(db, { agent: dee }, id)).toBe(true);
});

it("makes a ticket private for the asker or the team, never for a stranger", async () => {
  expect(await makePrivate(db, as(bob), id)).toBe(false);
  expect(await ticket(id)).toMatchObject({ visibility: "public" });
  expect(await makePrivate(db, as(ann), id)).toBe(true);
  expect(await makePrivate(db, as(ann), id)).toBe(false);
  expect(await makePrivate(db, { agent: boss }, await ask("Other"))).toBe(true);
});

it("disappears everywhere at once", async () => {
  const file = crypto.randomUUID();
  await db.insert(attachments).values({ id: file, fileName: "a.pdf", contentType: "application/pdf", size: 1, uploader: ann.id, messageId: question });
  expect(await fileFor(db, file, { userId: bob.id })).not.toBeNull();
  await makePrivate(db, as(ann), id);
  expect(await getForumTicket(db, id, bob.id, "latest")).toBeNull();
  expect((await listForum(db, parseForum({}))).rows).toEqual([]);
  expect((await listForum(db, parseForum({ q: "Export" }))).rows).toEqual([]);
  expect(await forumPaths(db)).toEqual([]);
  expect(await fileFor(db, file, { userId: bob.id })).toBeNull();
  // Nor can anyone act on it any more, also not on what they wrote themselves.
  expect(await setLike(db, cat.id, bobs, true)).toBeNull();
  expect(await removeReply(db, as(bob), bobs)).toBe(false);
  expect(await replyAsMember(db, bob, id, "x", null)).toBeNull();
});

it("records who did it", async () => {
  await removeReply(db, { agent: boss }, bobs);
  await makePrivate(db, as(ann), id);
  expect((await audits()).map((a) => [a.actor, a.action])).toEqual([
    [boss.email, "ticket: reply"],
    [boss.email, `ticket: remove ${bobs}`],
    [ann.email, "ticket: private"],
  ]);
  expect(describeActivity("ticket: private")).toBe("made the ticket private");
  expect(describeActivity("ticket: remove 12")).toBe("removed a reply");
});

it("solving starts the seven days, for the asker only, on public and private tickets", async () => {
  expect(await solveMyTicket(db, bob.id, id)).toBe(false);
  const secret = await ask("Secret", "private");
  expect(await solveMyTicket(db, bob.id, secret)).toBe(false);
  expect(await solveMyTicket(db, ann.id, secret)).toBe(true);
  expect(await solveMyTicket(db, ann.id, id)).toBe(true);
  expect(await ticket(id)).toMatchObject({ status: "solved", solvedAt: expect.any(Date) });
  expect(await solveMyTicket(db, ann.id, id)).toBe(false);
});

it("shows a rating only to the person who gave it", async () => {
  await solveMyTicket(db, ann.id, id);
  expect(await mine.myRating(db, ann.id, id)).toBeNull();
  await mine.rateMyTicket(db, ann.id, id, 4, "");
  expect(await mine.myRating(db, ann.id, id)).toBe(4);
  expect(await mine.myRating(db, bob.id, id)).toBeNull();
});

it("a reply and the removal of what it answers can happen at the same moment", async () => {
  for (let i = 0; i < 15; i++) {
    const target = (await replyAsMember(db, bob, id, "spam", null))!.messageId;
    const [answered, gone] = await Promise.allSettled([replyAsMember(db, cat, id, "answer", target), removeReply(db, { agent: boss }, target)]);
    expect(gone).toMatchObject({ status: "fulfilled", value: true });
    // Either the answer came first, or it is refused with a reason.
    if (answered.status === "rejected") expect(answered.reason).toBeInstanceOf(ParentGone);
  }
});

it("lets the asker switch a ticket between private and public, and nobody else", async () => {
  await makePrivate(db, as(ann), id);
  expect(await makePublic(db, bob.id, bob.email, id)).toBe(false);
  expect(await ticket(id)).toMatchObject({ visibility: "private" });
  expect(await makePublic(db, ann.id, ann.email, id)).toBe(true);
  expect(await makePublic(db, ann.id, ann.email, id)).toBe(false);
  expect(await ticket(id)).toMatchObject({ visibility: "public" });
  expect((await listForum(db, parseForum({}))).rows.map((row) => row.id)).toContain(id);
  expect(await getForumTicket(db, id, bob.id, "latest")).not.toBeNull();
  expect((await audits()).map((a) => a.action)).toContain("ticket: public");
  expect(describeActivity("ticket: public")).toBe("made the ticket public");
});
