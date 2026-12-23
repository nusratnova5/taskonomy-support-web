import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import * as team from "@/db/agent-tickets";
import { forumPaths, getForumTicket, isPublic, listForum } from "@/db/forum";
import { replyAsMember } from "@/db/forum-changes";
import { agents, messageLikes, ticketMessages, tickets, topics } from "@/db/schema";
import { loadThread } from "@/db/thread";
import * as mine from "@/db/tickets";
import { PUBLIC_STATUSES, publicStatus } from "@/lib/forum/public";
import { FORUM_PAGE, parseForum } from "@/lib/forum/query";
import { STATUSES } from "@/lib/tickets/rules";
import { ann, ask, block, bob, boss, cat, people, removed, ticket } from "./forum-seed";
import { close, db, empty, setup } from "./helpers";

const list = async (params = {}) => (await listForum(db, parseForum(params))).rows;
const subjects = async (params = {}) => (await list(params)).map((r) => r.subject);
const say = async (who: typeof bob, id: number, body: string, parent: number | null = null) => (await replyAsMember(db, who, id, body, parent))!.messageId;
const answer = async (id: number, body: string, parent: number | null = null) => (await team.agentReply(db, boss, id, body, [], boss.id, parent))!.messageId;
const read = async (id: number, userId: string | null = null, sort: "latest" | "earliest" = "earliest") => (await getForumTicket(db, id, userId, sort))!;
const outline = async (id: number) => (await read(id)).thread.answers.map((g) => [g.answer.body, g.replies.map((r) => [r.body, r.replyingTo])]);

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await people();
  await db.insert(agents).values({ email: boss.email, role: "admin" });
});
afterAll(close);

it("lists newest activity first, counting other customers' replies", async () => {
  const first = await ask("first");
  await ask("second");
  expect(await subjects()).toEqual(["second", "first"]);
  await say(bob, first, "me too");
  expect(await subjects()).toEqual(["first", "second"]);
  expect(await subjects({ sort: "newest" })).toEqual(["second", "first"]);
});

it("does not count a note or a removed reply as activity", async () => {
  const first = await ask("first");
  await ask("second");
  await team.addNote(db, boss, first, "note");
  await removed(await say(bob, first, "spam"));
  expect(await subjects()).toEqual(["second", "first"]);
  expect((await list()).map((r) => r.replied)).toEqual([null, null]);
});

it("names the latest team and customer reply", async () => {
  const id = await ask("Export");
  expect((await list())[0]).toMatchObject({ askedBy: "Ann A.", status: "open", answered: null, replied: null });
  await answer(id, "one");
  await say(bob, id, "two");
  await say(cat, id, "three");
  expect((await list())[0]).toMatchObject({ status: "answered", answered: { name: "Nusrat N.", at: expect.any(Date) }, replied: { name: "Cat C.", at: expect.any(Date) } });
});

it("filters by topic and by each public status, as publicStatus says", async () => {
  const [topic] = await db.insert(topics).values({ slug: "time", title: "Time", position: 0 }).returning();
  for (const status of STATUSES) {
    for (const solvedAt of [null, new Date()]) {
      const id = await ask(`${status} ${solvedAt ? "dated" : "undated"}`);
      await db.update(tickets).set({ status, solvedAt }).where(eq(tickets.id, id));
    }
  }
  const all = await db.select().from(tickets);
  for (const status of PUBLIC_STATUSES) {
    const rows = await list({ status });
    expect(rows.map((r) => r.id).sort()).toEqual(all.filter((t) => publicStatus(t) === status).map((t) => t.id).sort());
    expect(rows.every((r) => r.status === status)).toBe(true);
  }
  await db.update(tickets).set({ topicId: topic.id }).where(eq(tickets.id, all[0].id));
  expect(await list({ topic: String(topic.id) })).toMatchObject([{ id: all[0].id, topic: "Time" }]);
});

it("searches titles and visible replies, taking % and _ as typed", async () => {
  const id = await ask("Discount of 50% missing");
  await ask("Discount of 500 missing");
  const code = await ask("Codes");
  await answer(code, "Use a_b here");
  await ask("aXb");
  expect(await subjects({ q: "50%" })).toEqual(["Discount of 50% missing"]);
  expect(await subjects({ q: "a_b" })).toEqual(["Codes"]);
  expect((await list({ q: "about discount of 50%" })).map((r) => r.id)).toEqual([id]);
});

it("gives one page, and says when there is more", async () => {
  for (let i = 0; i <= FORUM_PAGE; i++) await ask(`t${i}`);
  expect(await listForum(db, parseForum({}))).toMatchObject({ rows: { length: FORUM_PAGE }, more: true });
  expect(await listForum(db, parseForum({ page: "2" }))).toMatchObject({ rows: { length: FORUM_PAGE + 1 }, more: false });
  expect((await listForum(db, parseForum({ sort: "newest" }), 3)).rows.map((r) => r.subject)).toEqual([20, 19, 18].map((i) => `t${i}`));
});

it("shows replies under their answer and who a deeper one is for", async () => {
  const id = await ask("Export");
  const one = await answer(id, "one");
  const two = await say(bob, id, "two", one);
  await answer(id, "three", two);
  await say(cat, id, "four");
  expect(await outline(id)).toEqual([["one", [["two", null], ["three", "Bob B."]]], ["four", []]]);
  expect((await read(id, null, "latest")).thread.answers.map((g) => g.answer.body)).toEqual(["four", "one"]);
  expect((await read(id)).thread).toMatchObject({ count: 4, question: { body: "About Export", by: "asker", name: "Ann A." } });
});

it("keeps replies under a removed answer, without its text or name", async () => {
  const id = await ask("Export");
  const one = await say(bob, id, "one");
  await say(cat, id, "two", one);
  await removed(one);
  const thread = (await read(id)).thread;
  expect(thread.answers).toMatchObject([{ answer: { id: one, body: null, name: null, likes: 0, fileCount: 0 }, replies: [{ body: "two", replyingTo: "a removed reply" }] }]);
  expect(thread.count).toBe(1);
});

it("holds the place of a removed reply, but drops a blocked person's with nothing under it", async () => {
  const id = await ask("Export");
  await removed(await say(cat, id, "removed"));
  const kept = await say(bob, id, "with replies");
  await say(cat, id, "under it", kept);
  await say(bob, id, "alone");
  await block(bob.id);
  expect(await outline(id)).toEqual([[null, []], [null, [["under it", "a removed reply"]]]]);
  await block(bob.id, null);
  expect((await outline(id)).map(([body]) => body)).toEqual([null, "with replies", "alone"]);
});

it("keeps team replies when a former team member is blocked", async () => {
  const id = await ask("Export");
  await team.agentReply(db, { ...boss, name: "Bob Baker" }, id, "from the team", [], bob.id);
  await block(bob.id);
  expect(await outline(id)).toEqual([["from the team", []]]);
});

it("counts likes, says whether they are the reader's, and skips blocked people's", async () => {
  const id = await ask("Export");
  const one = await answer(id, "one");
  await db.insert(messageLikes).values([{ messageId: one, userId: bob.id }, { messageId: one, userId: cat.id }]);
  const seen = async (reader: string | null) => (await read(id, reader)).thread.answers[0].answer;
  expect(await seen(null)).toMatchObject({ likes: 2, liked: false, mine: false });
  expect(await seen(bob.id)).toMatchObject({ likes: 2, liked: true });
  expect(await seen(boss.id)).toMatchObject({ mine: true });
  await block(cat.id);
  expect(await seen(bob.id)).toMatchObject({ likes: 1 });
});

it("says whose ticket it is, and whether it still takes replies", async () => {
  const id = await ask("Export");
  expect(await read(id, ann.id)).toMatchObject({ mine: true, closed: false, teamAnswered: false, status: "open" });
  await answer(id, "one");
  await db.update(tickets).set({ status: "solved", solvedAt: new Date(Date.now() - 8 * 86_400_000) }).where(eq(tickets.id, id));
  expect(await read(id, bob.id)).toMatchObject({ mine: false, closed: true, teamAnswered: true, status: "solved" });
});

it("knows which tickets have a forum page", async () => {
  const id = await ask("Export");
  expect(await isPublic(db, id)).toBe(true);
  expect(await isPublic(db, await ask("Secret", "private"))).toBe(false);
  expect(await isPublic(db, 999_999)).toBe(false);
  await block(ann.id);
  expect(await isPublic(db, id)).toBe(false);
});

it("lists only team-answered tickets for search engines", async () => {
  const answered = await ask("answered");
  await say(bob, await ask("only customers"), "me too");
  await team.addNote(db, boss, await ask("only a note"), "note");
  await answer(answered, "one");
  await answer(await ask("private", "private"), "one");
  expect(await forumPaths(db)).toEqual([`/community/${answered}`]);
});

it("keeps other customers' names short for the asker once private", async () => {
  const id = await ask("Export");
  await answer(id, "one");
  await say(bob, id, "two");
  await db.update(tickets).set({ visibility: "private" }).where(eq(tickets.id, id));
  const thread = await loadThread(db, id, { userId: ann.id, files: true }, { shortNames: false, sort: "earliest" });
  expect([thread.question.name, ...thread.answers.map((g) => g.answer.name)]).toEqual(["Ann Archer", "Nusrat Nova", "Bob B."]);
});

it("shows older messages, saved before authors were recorded", async () => {
  const id = await ask("Old", "private");
  await answer(id, "one");
  await db.update(ticketMessages).set({ authorId: null });
  const thread = await loadThread(db, id, { userId: ann.id, files: true }, { shortNames: false, sort: "earliest" });
  expect(thread).toMatchObject({ question: { body: "About Old", mine: false }, answers: [{ answer: { body: "one" } }] });
  expect(await ticket(id)).toMatchObject({ visibility: "private" });
  expect(await mine.getMyTicket(db, ann.id, id)).not.toBeNull();
});
