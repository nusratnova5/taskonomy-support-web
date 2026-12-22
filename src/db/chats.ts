/** Chat access for the person who owns the chat. Every query names the owner. */
import { createHash } from "node:crypto";
import { and, asc, desc, eq, gt, ne, sql } from "drizzle-orm";
import type { ChatEvent } from "@/lib/chat/bus";
import type { Database } from "./client";
import { addMessage, addReply, type Tx } from "./conversation";
import { chatMessages, chats, tickets } from "./schema";

export type Chat = typeof chats.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type Executor = Database | Tx;
export type Owner = { userId: string } | { visitorHash: string };

export const hashVisitor = (token: string) => createHash("sha256").update(token).digest("hex");

export const ownerKey = (owner: Owner) => ("userId" in owner ? `u:${owner.userId}` : `v:${owner.visitorHash}`);

export const ownerOf = (chat: Chat): Owner =>
  chat.userId ? { userId: chat.userId } : { visitorHash: chat.visitorHash as string };

const ownedBy = (owner: Owner) => ("userId" in owner ? eq(chats.userId, owner.userId) : eq(chats.visitorHash, owner.visitorHash));

/** The owner's newest chat that is not closed. */
export async function findActiveChat(db: Executor, owner: Owner): Promise<Chat | null> {
  const [chat] = await db.select().from(chats).where(and(ownedBy(owner), ne(chats.status, "closed"))).orderBy(desc(chats.id)).limit(1);
  return chat ?? null;
}

/** The owner's newest chat, closed or not. */
export async function latestChat(db: Executor, owner: Owner): Promise<Chat | null> {
  const [chat] = await db.select().from(chats).where(ownedBy(owner)).orderBy(desc(chats.id)).limit(1);
  return chat ?? null;
}

export async function startChat(db: Executor, owner: Owner, who: { name: string | null; email: string | null }): Promise<Chat> {
  const [chat] = await db
    .insert(chats)
    .values({ ...owner, name: who.name, email: who.email })
    .returning();
  return chat;
}

/** Sent when the surrounding transaction commits, so nobody hears about a message that was rolled back. */
export async function notifyChat(db: Executor, chat: Chat, kind: ChatEvent["kind"]): Promise<void> {
  const event: ChatEvent = { chatId: chat.id, owner: ownerKey(ownerOf(chat)), kind };
  await db.execute(sql`select pg_notify('chat', ${JSON.stringify(event)})`);
}

/** A chat that has a ticket is copied into it, so the ticket stays the whole record. */
async function mirror(tx: Tx, ticketId: number, message: { authorKind: ChatMessage["authorKind"]; authorName: string; body: string }) {
  const [ticket] = await tx.select().from(tickets).where(eq(tickets.id, ticketId)).for("update");
  if (!ticket || message.authorKind === "system") return;
  if (message.authorKind === "ai") {
    // The assistant's words are the team's side of the conversation; they do not move the status.
    if (ticket.status !== "closed") await addMessage(tx, { ticketId, authorKind: "agent", authorName: message.authorName, body: message.body }, null);
    return;
  }
  // Null when the ticket is closed: the chat goes on, and the closed ticket stays closed.
  await addReply(tx, ticket, message.authorKind, message.authorName, message.body, null);
}

export async function postMessage(
  db: Executor,
  chat: Chat,
  message: { authorKind: ChatMessage["authorKind"]; authorName: string; body: string },
): Promise<ChatMessage> {
  // Inside a caller's transaction this is a savepoint, so everything still commits or rolls back together.
  return (db as Database).transaction(async (tx) => {
    const [row] = await tx.insert(chatMessages).values({ chatId: chat.id, ...message }).returning();
    const [saved] = await tx
      .update(chats)
      // Set in the database, the same moment the message got: a JavaScript date would cut it to milliseconds.
      .set({ lastMessageAt: sql`now()`, ...(message.authorKind === "customer" ? { lastCustomerAt: sql`now()` } : {}) })
      .where(eq(chats.id, chat.id))
      .returning({ ticketId: chats.ticketId });
    if (saved?.ticketId) await mirror(tx, saved.ticketId, message);
    await notifyChat(tx, chat, "message");
    return row;
  });
}

export const listMessages = (db: Executor, chatId: number, afterId = 0) =>
  db
    .select()
    .from(chatMessages)
    .where(and(eq(chatMessages.chatId, chatId), gt(chatMessages.id, afterId)))
    .orderBy(asc(chatMessages.id));

/** The owner's newest chat and its messages after `afterId`. Nothing for anyone else's. */
export async function messagesForOwner(db: Executor, owner: Owner, afterId: number) {
  const chat = await latestChat(db, owner);
  return { chat, messages: chat ? await listMessages(db, chat.id, afterId) : [] };
}

