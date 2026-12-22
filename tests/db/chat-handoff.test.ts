import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { attachContact, ticketForChat } from "@/db/chat-handoff";
import { findActiveChat, hashVisitor, postMessage, startChat, type Chat } from "@/db/chats";
import { agents, chats, ticketMessages, tickets, users } from "@/db/schema";
import { afterHandoff } from "@/lib/chat/respond";
import { close, db, empty, setup } from "./helpers";

const sent = vi.fn();
vi.mock("@/lib/mail/send", () => ({ sendMail: (mail: unknown) => sent(mail) }));

const visitor = { visitorHash: hashVisitor("handoff") };
const say = (chat: Chat, authorKind: "customer" | "ai" | "agent" | "system", body: string, authorName = "Someone") =>
  postMessage(db, chat, { authorKind, authorName, body });
const ticketMessagesOf = async (ticketId: number) =>
  (await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, ticketId)).orderBy(ticketMessages.id)).map((m) => [m.authorKind, m.authorName, m.body]);

beforeAll(setup);
beforeEach(async () => {
  await empty();
  sent.mockClear();
});
afterAll(close);

async function signedInChat() {
  const [ann] = await db.insert(users).values({ email: "ann@x.com", name: "Ann" }).returning();
  const chat = await startChat(db, { userId: ann.id }, { name: "Ann", email: "ann@x.com" });
  return { ann, chat };
}

it("gives a signed-in customer's chat a ticket with the whole transcript in order", async () => {
  const { ann, chat } = await signedInChat();
  await say(chat, "customer", "My clock will not sync. More detail follows.", "Ann");
  await say(chat, "ai", "Try pressing sync.", "Taskonomy assistant");
  await say(chat, "system", "joined");
  await say(chat, "customer", "Still broken", "Ann");
  const ticket = await ticketForChat(db, chat.id);
  expect(ticket).toMatchObject({ requesterId: ann.id, requesterEmail: "ann@x.com", requesterName: "Ann", status: "open", subject: "Chat: My clock will not sync. More detail follows." });
  expect(await ticketMessagesOf(ticket!.id)).toEqual([
    ["customer", "Ann", "My clock will not sync. More detail follows."],
    ["agent", "Taskonomy assistant", "Try pressing sync."],
    ["customer", "Ann", "Still broken"],
  ]);
  const [row] = await db.select().from(chats).where(eq(chats.id, chat.id));
  expect(row.ticketId).toBe(ticket!.id);
});

it("cuts a long first message to 80 characters in the subject", async () => {
  const { chat } = await signedInChat();
  await say(chat, "customer", "x".repeat(200));
  expect((await ticketForChat(db, chat.id))!.subject).toBe(`Chat: ${"x".repeat(80)}`);
});

it("makes no ticket for a visitor until they give an email, then exactly one", async () => {
  const chat = await startChat(db, visitor, { name: null, email: null });
  await say(chat, "customer", "Help please");
  expect(await ticketForChat(db, chat.id)).toBeNull();
  const first = await attachContact(db, visitor, { name: "Vic", email: " Vic@X.com " });
  expect(first?.chat).toMatchObject({ name: "Vic", email: "vic@x.com" });
  const second = await attachContact(db, visitor, { name: "Vic", email: "vic@x.com" });
  expect(second?.ticket.id).toBe(first?.ticket.id);
  expect(await db.select().from(tickets)).toHaveLength(1);
  expect(first?.ticket.requesterId).toBeNull();
});

it("makes one ticket when two callers ask at once", async () => {
  const { chat } = await signedInChat();
  await say(chat, "customer", "Hi");
  await Promise.all([ticketForChat(db, chat.id), ticketForChat(db, chat.id)]);
  expect(await db.select().from(tickets)).toHaveLength(1);
  expect(await db.select().from(ticketMessages)).toHaveLength(1);
});

it("does nothing for someone with no chat, and never touches another person's chat", async () => {
  expect(await attachContact(db, visitor, { name: "V", email: "v@x.com" })).toBeNull();
  const chat = await startChat(db, visitor, { name: null, email: null });
  await say(chat, "customer", "Hi");
  expect(await attachContact(db, { visitorHash: hashVisitor("someone else") }, { name: "X", email: "x@x.com" })).toBeNull();
  expect((await findActiveChat(db, visitor))?.email).toBeNull();
});

it("keeps a signed-in customer's own name and address", async () => {
  const { ann, chat } = await signedInChat();
  await say(chat, "customer", "Hi");
  const result = await attachContact(db, { userId: ann.id }, { name: "Mallory", email: "m@x.com" });
  expect(result?.chat).toMatchObject({ name: "Ann", email: "ann@x.com" });
});

it("copies later messages into the ticket and moves its status", async () => {
  const { chat } = await signedInChat();
  await say(chat, "customer", "Hi", "Ann");
  const ticket = (await ticketForChat(db, chat.id))!;
  await say(chat, "agent", "On it", "Sam");
  expect((await db.select().from(tickets).where(eq(tickets.id, ticket.id)))[0].status).toBe("waiting");
  await say(chat, "ai", "Automated note", "Taskonomy assistant");
  await say(chat, "system", "The AI assistant left");
  expect((await db.select().from(tickets).where(eq(tickets.id, ticket.id)))[0].status).toBe("waiting");
  await say(chat, "customer", "Thanks, one more thing", "Ann");
  expect((await db.select().from(tickets).where(eq(tickets.id, ticket.id)))[0].status).toBe("open");
  expect((await ticketMessagesOf(ticket.id)).map(([kind, , body]) => [kind, body])).toEqual([
    ["customer", "Hi"],
    ["agent", "On it"],
    ["agent", "Automated note"],
    ["customer", "Thanks, one more thing"],
  ]);
});

it("keeps chatting when the ticket was closed, without reopening it", async () => {
  const { chat } = await signedInChat();
  await say(chat, "customer", "Hi", "Ann");
  const ticket = (await ticketForChat(db, chat.id))!;
  await db.update(tickets).set({ status: "closed" }).where(eq(tickets.id, ticket.id));
  await say(chat, "customer", "Hello again", "Ann");
  expect((await db.select().from(tickets).where(eq(tickets.id, ticket.id)))[0].status).toBe("closed");
  expect(await ticketMessagesOf(ticket.id)).toHaveLength(1);
});

it("after a handoff, makes the ticket for a signed-in customer and tells admins and unrestricted agents only", async () => {
  await db.insert(agents).values([
    { email: "admin@x.com", role: "admin", scope: "assigned" },
    { email: "all@x.com", role: "agent", scope: "all" },
    { email: "mine@x.com", role: "agent", scope: "assigned" },
  ]);
  const { chat } = await signedInChat();
  await say(chat, "customer", "Hi", "Ann");
  await afterHandoff(db, chat.id);
  expect(await db.select().from(tickets)).toHaveLength(1);
  const mails = sent.mock.calls.map(([mail]) => mail as { to: string; text: string });
  expect(mails.map((m) => m.to).sort()).toEqual(["admin@x.com", "all@x.com"]);
  expect(mails[0].text).toContain(`/team/chats/${chat.id}`);
});

it("after a handoff, makes no ticket for a visitor who has not given an email, but still tells the team", async () => {
  await db.insert(agents).values({ email: "all@x.com", role: "agent", scope: "all" });
  const chat = await startChat(db, visitor, { name: null, email: null });
  await say(chat, "customer", "Hi");
  await afterHandoff(db, chat.id);
  expect(await db.select().from(tickets)).toHaveLength(0);
  expect(sent).toHaveBeenCalledTimes(1);
});
