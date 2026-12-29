import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import * as team from "@/db/agent-tickets";
import { agents, attachments, tickets } from "@/db/schema";
import { saveLimits } from "@/db/limits";
import * as mine from "@/db/tickets";
import { ann, ask, bob, boss, cat, messages, people, removed, ticket } from "./forum-seed";
import { close, db, empty, setup } from "./helpers";

type Person = { id: string; email: string; name: string };
let signedIn: Person | null;
const told = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/auth/session", () => ({
  requireUser: async (next: string) => {
    if (!signedIn) throw new Error(`redirect:/login?next=${next}`);
    return signedIn;
  },
}));
vi.mock("@/lib/mail/notify", () => ({ tellCustomer: told, tellTeam: told, tellReply: told, tellAssignee: told, tellPreviousAssignee: told }));

const forum = await import("@/app/community/actions");
const { submitReply } = await import("@/app/tickets/actions");
const { replyToRequest } = await import("@/app/contact/actions");

const form = (values: Record<string, string | number>, files: string[] = []) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, String(value));
  for (const file of files) data.append("file", file);
  return data;
};
const upload = async (uploader: string) => {
  const id = crypto.randomUUID();
  await db.insert(attachments).values({ id, fileName: "a.pdf", contentType: "application/pdf", size: 1, uploader });
  return id;
};
let id: number;

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await people();
  await db.insert(agents).values({ email: boss.email, role: "admin" });
  id = await ask("Export");
  signedIn = bob;
  told.mockClear();
});
afterAll(close);

const last = async (ticketId = id) => (await messages(ticketId)).at(-1)!;

it("needs a signed-in person for every action", async () => {
  signedIn = null;
  await expect(forum.postReply({}, form({ id, body: "x" }))).rejects.toThrow("redirect:/login?next=/community/1");
  await expect(forum.like(1, true)).rejects.toThrow("redirect:/login?next=/community");
  await expect(forum.removeMyReply({}, form({ messageId: 1 }))).rejects.toThrow("redirect:/login");
  await expect(forum.makeMyTicketPrivate({}, form({ id }))).rejects.toThrow("redirect:/login");
  await expect(forum.markSolved({}, form({ id }))).rejects.toThrow("redirect:/login");
  expect(await messages(id)).toHaveLength(1);
});

it("posts as the asker on one's own ticket, with files", async () => {
  await team.agentReply(db, boss, id, "Try this", [], boss.id);
  signedIn = ann;
  const file = await upload(ann.id);
  expect(await forum.postReply({}, form({ id, body: "No luck" }, [file]))).toEqual({ sent: 1 });
  expect(await last()).toMatchObject({ authorKind: "customer", authorId: ann.id, body: "No luck" });
  expect(await ticket(id)).toMatchObject({ status: "open" });
  expect(told).toHaveBeenCalledWith(expect.objectContaining({ id }), "customer");
  expect((await db.select().from(attachments))[0].messageId).toBe((await last()).id);
});

it("posts as another customer otherwise, and refuses files", async () => {
  expect(await forum.postReply({}, form({ id, body: "Same here" }))).toEqual({ sent: 1 });
  expect(await last()).toMatchObject({ authorKind: "member", authorId: bob.id });
  expect(told).toHaveBeenCalledWith(expect.objectContaining({ id }), "member");
  expect(await forum.postReply({}, form({ id, body: "x" }, [await upload(bob.id)]))).toEqual({ error: "Only the person who asked can attach files." });
  expect(await messages(id)).toHaveLength(2);
});

it("sends team members to the inbox, but not from their own ticket", async () => {
  signedIn = boss;
  expect(await forum.postReply({}, form({ id, body: "x" }))).toEqual({ error: "Answer from the team inbox." });
  expect(await messages(id)).toHaveLength(1);
  const own = await ask("Mine", "public", boss);
  expect(await forum.postReply({}, form({ id: own, body: "More" }))).toEqual({ sent: 1 });
  expect(await last(own)).toMatchObject({ authorKind: "customer" });
});

it("says so when the ticket is no longer public", async () => {
  await db.update(tickets).set({ visibility: "private" }).where(eq(tickets.id, id));
  const refused = { error: "This ticket is no longer open for replies." };
  expect(await forum.postReply({}, form({ id, body: "x" }))).toEqual(refused);
  expect(await forum.postReply({}, form({ id: 999_999, body: "x" }))).toEqual(refused);
  expect(await messages(id)).toHaveLength(1);
  expect(told).not.toHaveBeenCalled();
});

it("refuses a reply eight days after solving, before the daily tidy-up", async () => {
  await db.update(tickets).set({ status: "solved", solvedAt: new Date(Date.now() - 8 * 86_400_000) }).where(eq(tickets.id, id));
  expect(await forum.postReply({}, form({ id, body: "x" }))).toHaveProperty("error");
});

it("says so when the reply being answered is gone", async () => {
  await forum.postReply({}, form({ id, body: "one" }));
  const parentId = (await last()).id;
  await removed(parentId);
  signedIn = cat;
  expect(await forum.postReply({}, form({ id, body: "two", parentId }))).toEqual({ error: "The reply you are answering is no longer there." });
  signedIn = ann;
  expect(await submitReply({}, form({ id, body: "two", parentId }))).toEqual({ error: "The reply you are answering is no longer there." });
  expect(await messages(id)).toHaveLength(2);
});

it("answers one reply, and refuses a parent that is not a number", async () => {
  await forum.postReply({}, form({ id, body: "one" }));
  const parentId = (await last()).id;
  signedIn = cat;
  expect(await forum.postReply({}, form({ id, body: "two", parentId }))).toEqual({ sent: 1 });
  expect(await last()).toMatchObject({ parentId, body: "two" });
  expect(await forum.postReply({}, form({ id, body: "three", parentId: "x" }))).toHaveProperty("error");
  expect(await messages(id)).toHaveLength(3);
});

it("answers one reply on a private ticket and through a private link", async () => {
  signedIn = ann;
  const secret = await ask("Secret", "private");
  const first = (await team.agentReply(db, boss, secret, "one", [], boss.id))!.messageId;
  expect(await submitReply({}, form({ id: secret, body: "two", parentId: first }))).toEqual({ sent: 1 });
  expect(await last(secret)).toMatchObject({ parentId: first });
  const guest = await mine.createGuestTicket(db, { name: "V", email: "v@x.com", body: "B" });
  const second = (await team.agentReply(db, boss, guest.id, "one", [], boss.id))!.messageId;
  expect(await replyToRequest({}, form({ token: guest.token, body: "two", parentId: second }))).toEqual({ sent: 1 });
  expect(await last(guest.id)).toMatchObject({ parentId: second });
  expect(await replyToRequest({}, form({ token: guest.token, body: "x", parentId: first }))).toEqual({ error: "The reply you are answering is no longer there." });
});

it("allows 20 replies an hour to others and 100 likes", async () => {
  for (let i = 0; i < 20; i++) expect(await forum.postReply({}, form({ id, body: `r${i}` }))).toEqual({ sent: 1 });
  expect(await forum.postReply({}, form({ id, body: "one more" }))).toHaveProperty("error");
  const target = (await last()).id;
  signedIn = cat;
  for (let i = 0; i < 100; i++) expect(await forum.like(target, i % 2 === 0)).toHaveProperty("likes");
  expect(await forum.like(target, true)).toHaveProperty("error");
});

it("likes, and says so when that is not possible", async () => {
  await forum.postReply({}, form({ id, body: "one" }));
  const target = (await last()).id;
  expect(await forum.like(target, true)).toEqual({ error: "This reply cannot be liked." });
  signedIn = cat;
  expect(await forum.like(target, true)).toEqual({ likes: 1, liked: true });
  expect(await forum.like("x" as never, true)).toHaveProperty("error");
});

it("removes one's own reply only", async () => {
  await forum.postReply({}, form({ id, body: "one" }));
  const messageId = (await last()).id;
  signedIn = cat;
  expect(await forum.removeMyReply({}, form({ messageId }))).toHaveProperty("error");
  signedIn = bob;
  expect(await forum.removeMyReply({}, form({ messageId }))).toEqual({ sent: 1 });
  expect((await last()).removedAt).not.toBeNull();
});

it("lets only the asker solve it or make it private", async () => {
  expect(await forum.markSolved({}, form({ id }))).toHaveProperty("error");
  expect(await forum.makeMyTicketPrivate({}, form({ id }))).toHaveProperty("error");
  expect(await ticket(id)).toMatchObject({ status: "open", visibility: "public" });
  signedIn = ann;
  expect(await forum.markSolved({}, form({ id }))).toEqual({ sent: 1 });
  await expect(forum.makeMyTicketPrivate({}, form({ id }))).rejects.toThrow("redirect:/tickets/1");
  expect(await ticket(id)).toMatchObject({ status: "solved", visibility: "private" });
});

it("takes the asker to the private page when the ticket turned private while they were writing", async () => {
  await db.update(tickets).set({ visibility: "private" }).where(eq(tickets.id, id));
  signedIn = ann;
  const posting = forum.postReply({}, form({ id, body: "More" }));
  await expect(posting).rejects.toThrow(/^redirect:\/tickets\/1\?reply=\d+#reply-\d+$/);
  expect(await last()).toMatchObject({ body: "More", authorKind: "customer" });
  expect(told).toHaveBeenCalledWith(expect.objectContaining({ id }), "customer");
});

it("follows the limits an admin set, for replies and likes", async () => {
  await saveLimits(db, boss.email, { forumReplies: { on: true, amount: 1 }, ownReplies: { on: true, amount: 2 }, likes: { on: true, amount: 1 } });
  expect(await forum.postReply({}, form({ id, body: "one" }))).toEqual({ sent: 1 });
  expect(await forum.postReply({}, form({ id, body: "two" }))).toEqual({ error: "You can post 1 reply an hour on other people’s tickets. Please try again later." });
  const target = (await last()).id;
  signedIn = ann;
  expect(await forum.like(target, true)).toHaveProperty("likes", 1);
  expect(await forum.like(target, false)).toEqual({ error: "You can like or unlike 1 time an hour. Please try again later." });
  // The same count on the forum and on the private page.
  expect(await forum.postReply({}, form({ id, body: "three" }))).toEqual({ sent: 1 });
  expect(await submitReply({}, form({ id, body: "four" }))).toEqual({ sent: 1 });
  expect(await submitReply({}, form({ id, body: "five" }))).toEqual({ error: "You can post 2 replies an hour on your own tickets. Please try again later." });
  await saveLimits(db, boss.email, { forumReplies: { on: false } });
  signedIn = bob;
  for (let i = 0; i < 25; i++) expect(await forum.postReply({}, form({ id, body: `r${i}` }))).toEqual({ sent: 1 });
});
