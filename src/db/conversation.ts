/** Shared by the customer and team queries. */
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { statusAfterReply } from "@/lib/tickets/rules";
import type { Database } from "./client";
import { attachments, ticketMessages, tickets } from "./schema";

export class FilesGone extends Error {
  constructor() {
    super("Some files are no longer there. Attach the files again.");
  }
}

export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type Ticket = typeof tickets.$inferSelect;

/** `withNotes` is for the team only. */
export async function loadMessages(db: Database, ticketId: number, withNotes: boolean) {
  const messages = await db
    .select()
    .from(ticketMessages)
    .where(and(eq(ticketMessages.ticketId, ticketId), withNotes ? undefined : eq(ticketMessages.internal, false)))
    .orderBy(asc(ticketMessages.id));
  const files = messages.length
    ? await db
        .select({ id: attachments.id, messageId: attachments.messageId, fileName: attachments.fileName, size: attachments.size })
        .from(attachments)
        .where(inArray(attachments.messageId, messages.map((m) => m.id)))
    : [];
  return messages.map((message) => ({ ...message, files: files.filter((f) => f.messageId === message.id) }));
}

export async function addMessage(
  tx: Tx,
  message: typeof ticketMessages.$inferInsert,
  files: { ids: string[]; uploader: string } | null,
) {
  const [row] = await tx.insert(ticketMessages).values(message).returning({ id: ticketMessages.id });
  const ids = [...new Set(files?.ids)];
  if (files && ids.length) {
    // Only the sender's own, not yet used uploads can be attached.
    const claimed = await tx
      .update(attachments)
      .set({ messageId: row.id })
      .where(and(inArray(attachments.id, ids), eq(attachments.uploader, files.uploader), isNull(attachments.messageId)))
      .returning({ id: attachments.id });
    // Throwing undoes the whole message: better than sending it without its files.
    if (claimed.length !== ids.length) throw new FilesGone();
  }
}

/** Locks the ticket, adds the reply and moves the status. Null if replies are closed. */
export async function addReply(
  tx: Tx,
  ticket: Ticket,
  who: "customer" | "agent",
  authorName: string,
  body: string,
  files: { ids: string[]; uploader: string } | null,
) {
  const status = statusAfterReply(ticket.status, who);
  if (!status) return null;
  await addMessage(tx, { ticketId: ticket.id, authorKind: who, authorName, body }, files);
  await tx.update(tickets).set({ status, solvedAt: null, updatedAt: new Date() }).where(eq(tickets.id, ticket.id));
  return { ...ticket, status };
}
