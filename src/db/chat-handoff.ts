/** Turning a chat into a ticket. */
import { eq } from "drizzle-orm";
import { findActiveChat, listMessages, notifyChat, type Chat, type Owner } from "./chats";
import type { Database } from "./client";
import { addMessage, type Ticket } from "./conversation";
import { normalizeEmail } from "./email";
import { chats, tickets } from "./schema";

const SUBJECT_LENGTH = 80;

/** The chat's ticket, made now if it has none and we know who to write to. Null while we have no email. */
export async function ticketForChat(db: Database, chatId: number): Promise<Ticket | null> {
  return db.transaction(async (tx) => {
    // Locked, so two callers make one ticket.
    const [chat] = await tx.select().from(chats).where(eq(chats.id, chatId)).for("update");
    if (!chat) return null;
    if (chat.ticketId) return (await tx.select().from(tickets).where(eq(tickets.id, chat.ticketId)))[0] ?? null;
    if (!chat.email) return null;

    const messages = (await listMessages(tx, chatId)).filter((m) => m.authorKind !== "system");
    const first = messages.find((m) => m.authorKind === "customer");
    const [ticket] = await tx
      .insert(tickets)
      .values({
        requesterId: chat.userId,
        requesterEmail: chat.email,
        requesterName: chat.name,
        subject: `Chat: ${(first?.body ?? "").replace(/\s+/g, " ").trim().slice(0, SUBJECT_LENGTH)}`,
      })
      .returning();
    for (const m of messages) {
      await addMessage(
        tx,
        { ticketId: ticket.id, authorKind: m.authorKind === "customer" ? "customer" : "agent", authorName: m.authorName, body: m.body, createdAt: m.createdAt },
        null,
      );
    }
    await tx.update(chats).set({ ticketId: ticket.id }).where(eq(chats.id, chatId));
    return ticket;
  });
}

/** A visitor tells us who they are. A signed-in customer's own details, and an address already given, are kept. */
export async function attachContact(db: Database, owner: Owner, input: { name: string; email: string }): Promise<{ chat: Chat; ticket: Ticket } | null> {
  const chat = await findActiveChat(db, owner);
  if (!chat) return null;
  if (!chat.userId && !chat.email) {
    await db.update(chats).set({ name: input.name.trim(), email: normalizeEmail(input.email) }).where(eq(chats.id, chat.id));
  }
  const ticket = await ticketForChat(db, chat.id);
  const [fresh] = await db.select().from(chats).where(eq(chats.id, chat.id));
  await notifyChat(db, fresh, "state");
  return ticket ? { chat: fresh, ticket } : null;
}
