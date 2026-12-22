import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { findActiveChat, hashVisitor, messagesForOwner, postMessage, startChat } from "@/db/chats";
import { chats, users } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";

const A = { visitorHash: hashVisitor("token-a") };
const B = { visitorHash: hashVisitor("token-b") };
const nobody = { name: null, email: null };
const say = (chat: Awaited<ReturnType<typeof startChat>>, body: string, authorKind: "customer" | "ai" | "agent" | "system" = "customer") =>
  postMessage(db, chat, { authorKind, authorName: "Someone", body });

beforeAll(setup);
beforeEach(empty);
afterAll(close);

it("keeps a visitor to their own chat", async () => {
  const chat = await startChat(db, A, nobody);
  await say(chat, "hello");
  expect(await messagesForOwner(db, B, 0)).toEqual({ chat: null, messages: [] });
  const mine = await messagesForOwner(db, A, 0);
  expect(mine.chat?.id).toBe(chat.id);
  expect(mine.messages.map((m) => m.body)).toEqual(["hello"]);
});

it("keeps a signed-in customer to their own chat", async () => {
  const [ann, bob] = await db
    .insert(users)
    .values([{ email: "ann@x.com" }, { email: "bob@x.com" }])
    .returning();
  const chat = await startChat(db, { userId: ann.id }, { name: "Ann", email: "ann@x.com" });
  await say(chat, "hi");
  expect((await messagesForOwner(db, { userId: bob.id }, 0)).messages).toEqual([]);
  expect((await messagesForOwner(db, { userId: ann.id }, 0)).messages).toHaveLength(1);
  expect(chat.email).toBe("ann@x.com");
});

it("reuses an open chat and starts a new one after it is closed", async () => {
  const chat = await startChat(db, A, nobody);
  expect((await findActiveChat(db, A))?.id).toBe(chat.id);
  expect((await findActiveChat(db, A))?.id).toBe(chat.id);
  await db.update(chats).set({ status: "closed" }).where(eq(chats.id, chat.id));
  expect(await findActiveChat(db, A)).toBeNull();
});

it("returns only messages after the given id", async () => {
  const chat = await startChat(db, A, nobody);
  const first = await say(chat, "one");
  await say(chat, "two");
  const later = await messagesForOwner(db, A, first.id);
  expect(later.messages.map((m) => m.body)).toEqual(["two"]);
});

it("rejects a chat with both or neither owner", async () => {
  const [user] = await db.insert(users).values({ email: "c@x.com" }).returning();
  await expect(db.insert(chats).values({ userId: user.id, visitorHash: "x" })).rejects.toThrow();
  await expect(db.insert(chats).values({})).rejects.toThrow();
});

it("stamps last_customer_at only for customer messages", async () => {
  const chat = await startChat(db, A, nobody);
  await say(chat, "bot reply", "ai");
  const [afterAi] = await db.select().from(chats).where(eq(chats.id, chat.id));
  expect(afterAi.lastCustomerAt).toBeNull();
  await say(chat, "question");
  const [afterCustomer] = await db.select().from(chats).where(eq(chats.id, chat.id));
  expect(afterCustomer.lastCustomerAt).not.toBeNull();
});
