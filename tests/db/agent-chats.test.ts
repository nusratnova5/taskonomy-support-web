import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { assignChat, agentSay, chatForAgent, closeChat, countWaiting, getChat, listChats, markSeen, setAi } from "@/db/agent-chats";
import { ticketForChat } from "@/db/chat-handoff";
import { findActiveChat, hashVisitor, postMessage, startChat, type Chat } from "@/db/chats";
import { agents, auditLog, chats, tickets } from "@/db/schema";
import type { Model } from "@/lib/chat/gemini";
import { respond } from "@/lib/chat/respond";
import { close, db, empty, setup } from "./helpers";
import { seed } from "./seed";

const sam = { email: "sam@x.com", scope: "all" as const, name: "Sam" };
const lee = { email: "lee@x.com", scope: "assigned" as const, name: "Lee" };
const visitor = (n: string) => ({ visitorHash: hashVisitor(n) });

async function chatFor(name: string, status: Chat["status"] = "waiting_team", assignee: string | null = null) {
  const chat = await startChat(db, visitor(name), { name: null, email: null });
  await postMessage(db, chat, { authorKind: "customer", authorName: "Visitor", body: `question from ${name}` });
  await db.update(chats).set({ status, assignee }).where(eq(chats.id, chat.id));
  return chat;
}
const audits = async () => (await db.select().from(auditLog)).map((a) => [a.actor, a.action, a.target]);

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await db.insert(agents).values([
    { email: "sam@x.com", role: "agent", scope: "all" },
    { email: "lee@x.com", role: "agent", scope: "assigned" },
  ]);
});
afterAll(close);

it("shows an agent limited to assigned work only the chats assigned to them", async () => {
  const unassigned = await chatFor("a");
  const mine = await chatFor("b", "team", "lee@x.com");
  const others = await chatFor("c", "team", "sam@x.com");
  expect((await listChats(db, lee, "all")).map((c) => c.id)).toEqual([mine.id]);
  expect(await getChat(db, unassigned.id, lee)).toBeNull();
  expect(await chatForAgent(db, others.id, lee)).toBeNull();
  expect((await getChat(db, mine.id, lee))?.messages).toHaveLength(1);
  expect((await listChats(db, sam, "all")).map((c) => c.id).sort()).toEqual([unassigned.id, mine.id, others.id].sort());
});

it("counts and lists the waiting and the mine views", async () => {
  await chatFor("a");
  await chatFor("b");
  const mine = await chatFor("c", "team", "sam@x.com");
  await chatFor("d", "ai");
  expect(await countWaiting(db, sam)).toBe(2);
  expect(await countWaiting(db, lee)).toBe(0);
  expect((await listChats(db, sam, "waiting")).map((c) => c.status)).toEqual(["waiting_team", "waiting_team"]);
  expect((await listChats(db, sam, "mine")).map((c) => c.id)).toEqual([mine.id]);
});

it("marks a chat unread until the team has seen it, and gives a preview", async () => {
  // Earlier chats with several messages, so a chat's id and its messages' ids are not the same numbers.
  const earlier = await chatFor("earlier", "closed");
  await postMessage(db, earlier, { authorKind: "customer", authorName: "Visitor", body: "one" });
  await postMessage(db, earlier, { authorKind: "customer", authorName: "Visitor", body: "two" });
  const chat = await chatFor("a");
  const mine = async () => (await listChats(db, sam, "all")).find((c) => c.id === chat.id)!;
  expect(await mine()).toMatchObject({ unread: true, preview: "question from a" });
  await markSeen(db, sam, chat.id);
  expect((await mine()).unread).toBe(false);
  await postMessage(db, chat, { authorKind: "customer", authorName: "Visitor", body: "hello?" });
  expect(await mine()).toMatchObject({ unread: true, preview: "hello?" });
});

it("lets an agent reply: the chat is theirs, the status is team, it is audited", async () => {
  const chat = await chatFor("a");
  const said = await agentSay(db, sam, chat.id, "Hi, I'm Sam");
  expect(said).toMatchObject({ status: "team", assignee: "sam@x.com" });
  const messages = (await getChat(db, chat.id, sam))!.messages;
  expect(messages.at(-1)).toMatchObject({ authorKind: "agent", authorName: "Sam", body: "Hi, I'm Sam" });
  expect(await audits()).toContainEqual(["sam@x.com", "chat: reply", String(chat.id)]);
  expect((await listChats(db, sam, "all"))[0].unread).toBe(false);
});

it("keeps the ticket up to date when a chat with a ticket gets a reply", async () => {
  const chat = await startChat(db, visitor("t"), { name: "Vic", email: "v@x.com" });
  await postMessage(db, chat, { authorKind: "customer", authorName: "Vic", body: "Help" });
  const ticket = (await ticketForChat(db, chat.id))!;
  await agentSay(db, sam, chat.id, "On it");
  expect((await db.select().from(tickets).where(eq(tickets.id, ticket.id)))[0].status).toBe("waiting");
});

it("does not let an agent reach a chat outside their scope, or a closed one", async () => {
  const chat = await chatFor("a");
  expect(await agentSay(db, lee, chat.id, "hi")).toBeNull();
  expect(await setAi(db, lee, chat.id, true)).toBeNull();
  expect(await closeChat(db, lee, chat.id)).toBeNull();
  expect(await assignChat(db, lee, chat.id, "lee@x.com")).toBeNull();
  await closeChat(db, sam, chat.id);
  expect(await agentSay(db, sam, chat.id, "too late")).toBeNull();
  expect(await audits()).not.toContainEqual(["lee@x.com", "chat: reply", String(chat.id)]);
});

it("turns the AI on and off for a chat, with a note in the chat and in the audit log", async () => {
  await seed();
  const chat = await chatFor("a", "team", "sam@x.com");
  const model: Model = { generate: async () => ({ reply: "Register the device.", handoff: false }) };
  const ask = () => postMessage(db, chat, { authorKind: "customer", authorName: "Visitor", body: "How do I connect a terminal for attendance?" });

  await ask();
  expect(await respond(db, chat.id, model)).toBe("skipped");

  expect((await setAi(db, sam, chat.id, true))?.status).toBe("ai");
  await ask();
  expect(await respond(db, chat.id, model)).toBe("answered");

  expect((await setAi(db, sam, chat.id, false))?.status).toBe("team");
  await ask();
  expect(await respond(db, chat.id, model)).toBe("skipped");

  const kinds = (await getChat(db, chat.id, sam))!.messages.filter((m) => m.authorKind === "system").map((m) => m.body);
  expect(kinds).toEqual(["The AI assistant joined", "The AI assistant left"]);
  expect(await audits()).toEqual(expect.arrayContaining([["sam@x.com", "chat: ai on", String(chat.id)], ["sam@x.com", "chat: ai off", String(chat.id)]]));
});

it("closes a chat so the customer's next message starts a new one", async () => {
  const chat = await chatFor("a");
  await closeChat(db, sam, chat.id);
  expect(await findActiveChat(db, visitor("a"))).toBeNull();
  expect(await audits()).toContainEqual(["sam@x.com", "chat: close", String(chat.id)]);
});

it("assigns a chat to a team member, and refuses someone who is not on the team", async () => {
  const chat = await chatFor("a");
  expect((await assignChat(db, sam, chat.id, "lee@x.com"))?.assignee).toBe("lee@x.com");
  expect((await listChats(db, lee, "all")).map((c) => c.id)).toEqual([chat.id]);
  expect(await assignChat(db, sam, chat.id, "nobody@x.com")).toBeNull();
  expect((await assignChat(db, sam, chat.id, null))?.assignee).toBeNull();
});

it("counts a customer message as unread even a microsecond after the team last looked", async () => {
  const chat = await chatFor("a");
  await db.execute(sql`update chats set team_seen_at = '2026-12-22 12:00:00.123+00', last_customer_at = '2026-12-22 12:00:00.123400+00' where id = ${chat.id}`);
  expect((await listChats(db, sam, "all"))[0].unread).toBe(true);
  await db.execute(sql`update chats set last_customer_at = '2026-12-22 12:00:00.123+00' where id = ${chat.id}`);
  expect((await listChats(db, sam, "all"))[0].unread).toBe(false);
});
