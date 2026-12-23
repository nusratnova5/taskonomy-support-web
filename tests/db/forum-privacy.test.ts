import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import * as team from "@/db/agent-tickets";
import { fileFor } from "@/db/attachments";
import { forumPaths, getForumTicket, listForum } from "@/db/forum";
import { replyAsMember } from "@/db/forum-changes";
import { agents, attachments, messageLikes, ticketMessages, tickets } from "@/db/schema";
import { addTag } from "@/db/tags";
import { loadThread } from "@/db/thread";
import * as mine from "@/db/tickets";
import { parseForum } from "@/lib/forum/query";
import { ann, ask, block, bob, boss, cat, messages, nameless, people, removed } from "./forum-seed";
import { close, db, empty, setup } from "./helpers";

const dee = { email: "dee@x.com", scope: "assigned" as const, name: "Dee" };
let open: number;
let secret: number;
let blocked: number;
const files: Record<string, string> = {};

async function attach(name: string, messageId: number) {
  files[name] = crypto.randomUUID();
  await db.insert(attachments).values({ id: files[name], fileName: `${name}-FILENAME.pdf`, contentType: "application/pdf", size: 1, uploader: ann.id, messageId });
}
const search = async (q: string) => (await listForum(db, parseForum({ q }))).rows.map((r) => r.id);

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await people();
  await db.insert(agents).values([{ email: boss.email, role: "admin" }, { email: dee.email, role: "agent", scope: "assigned" }]);
  // Someone without a name: their email address is what gets saved as the author.
  open = await ask("Export", "public", nameless as never);
  secret = await ask("PRIVATE-SUBJECT", "private");
  blocked = await ask("BLOCKED-SUBJECT", "public", cat);
  await team.agentReply(db, boss, secret, "PRIVATE-ANSWER", [], boss.id);
  await team.agentReply(db, boss, blocked, "To the blocked", [], boss.id);
  await team.agentReply(db, boss, open, "Try this", [], boss.id);
  await team.addNote(db, boss, open, "SECRETNOTE");
  await replyAsMember(db, bob, open, "Works for me", null);
  await replyAsMember(db, bob, open, "REMOVEDTEXT", null);
  await addTag(db, boss, [open], "SECRETTAG");
  await db.update(tickets).set({ assignee: boss.email, priority: "urgent", rating: 1, ratingComment: "RATINGTEXT" }).where(eq(tickets.id, open));
  const list = await messages(open);
  await db.insert(messageLikes).values(list.filter((m) => m.body === "Try this").map((m) => ({ messageId: m.id, userId: bob.id })));
  const gone = list.find((m) => m.body === "REMOVEDTEXT")!;
  await removed(gone.id);
  await attach("open", list[0].id);
  await attach("gone", gone.id);
  await attach("note", list.find((m) => m.internal)!.id);
  await attach("secret", (await messages(secret))[0].id);
  await attach("blocked", (await messages(blocked))[0].id);
  await block(cat.id);
});
afterAll(close);

it("shows nothing private anywhere on the forum", async () => {
  const everything = JSON.stringify([
    await listForum(db, parseForum({})),
    await getForumTicket(db, open, null, "latest"),
    await getForumTicket(db, open, bob.id, "earliest"),
    await getForumTicket(db, open, nameless.id, "latest"),
    await forumPaths(db),
  ]);
  expect(everything).toContain("Try this");
  for (const hidden of ["SECRETNOTE", "REMOVEDTEXT", "SECRETTAG", "RATINGTEXT", "urgent", "@", ann.id, bob.id, cat.id, nameless.id, boss.id, "PRIVATE-", "BLOCKED-", "Baker", "Nova"]) {
    expect(everything, hidden).not.toContain(hidden);
  }
});

it("answers the same for a private, a blocked person's and a missing ticket", async () => {
  for (const id of [secret, blocked, 999_999]) {
    for (const reader of [null, bob.id, ann.id, cat.id]) expect(await getForumTicket(db, id, reader, "latest")).toBeNull();
  }
});

it("finds nothing by hidden words, names or addresses", async () => {
  expect(await search("Try this")).toEqual([open]);
  for (const q of ["SECRETNOTE", "REMOVEDTEXT", "PRIVATE-SUBJECT", "PRIVATE-ANSWER", "BLOCKED-SUBJECT", nameless.email, "Baker", boss.email, "SECRETTAG", String(secret), `#${secret}`]) {
    expect(await search(q), q).toEqual([]);
  }
});

it("tells a visitor how many files there are, not what they are called", async () => {
  const visitor = await getForumTicket(db, open, null, "latest");
  expect(visitor!.thread.question).toMatchObject({ fileCount: 1, files: [] });
  const signedIn = await getForumTicket(db, open, bob.id, "latest");
  expect(signedIn!.thread.question).toMatchObject({ fileCount: 1, files: [{ id: files.open, fileName: "open-FILENAME.pdf" }] });
});

it("opens files only where the reader may read the message", async () => {
  const may = async (name: string, viewer: Parameters<typeof fileFor>[2]) => Boolean(await fileFor(db, files[name], viewer));
  expect(await may("open", { userId: bob.id })).toBe(true);
  for (const name of ["gone", "note", "secret", "blocked"]) expect(await may(name, { userId: bob.id }), name).toBe(false);
  expect(await may("gone", { userId: nameless.id })).toBe(false);
  expect(await may("secret", { userId: ann.id })).toBe(true);
  for (const name of ["open", "gone", "note", "secret", "blocked"]) expect(await may(name, { agent: boss }), name).toBe(true);
  // Limited to their own tickets, but as free as any customer to read the forum.
  expect(await may("open", { agent: dee })).toBe(true);
  for (const name of ["gone", "note", "secret", "blocked"]) expect(await may(name, { agent: dee }), name).toBe(false);
  expect(await may("open", { guestTicketId: open })).toBe(true);
  expect(await may("secret", { guestTicketId: open })).toBe(false);
});

it("leaves a removed reply out of what the asker reads too", async () => {
  await db.update(tickets).set({ visibility: "private" }).where(eq(tickets.id, open));
  const own = await loadThread(db, open, { userId: nameless.id, files: true }, { shortNames: false, sort: "earliest" });
  expect([own.question.body, ...own.answers.map((g) => g.answer.body)]).toEqual(["About Export", "Try this", "Works for me", null]);
  expect(await mine.getMyTicket(db, nameless.id, open)).not.toHaveProperty("messages");
  expect(await db.$count(ticketMessages, eq(ticketMessages.ticketId, open))).toBe(5);
});
