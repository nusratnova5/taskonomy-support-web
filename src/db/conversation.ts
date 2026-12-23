/** Shared by the customer and team queries. */
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { statusAfterReply } from "@/lib/tickets/rules";
import type { Database } from "./client";
import { attachments, ticketMessages, tickets } from "./schema";
import { shown } from "./scope";

/** A reply that was not saved, with a reason the writer can be shown. */
export class Refused extends Error {}

export class FilesGone extends Refused {
  constructor() {
    super("Some files are no longer there. Attach the files again.");
  }
}

export class ParentGone extends Refused {
  constructor() {
    super("The reply you are answering is no longer there.");
  }
}

export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type Ticket = typeof tickets.$inferSelect;
/** "customer" asked the question; "member" is another customer on the forum. */
export type Author = { kind: "customer" | "agent" | "member"; id: string | null; name: string };
/** The ticket after a reply, and the reply itself. */
export type Saved = Ticket & { messageId: number };

/** `withNotes` is for the team only: it also brings removed replies. */
export async function loadMessages(db: Database, ticketId: number, withNotes: boolean) {
  const messages = await db
    .select()
    .from(ticketMessages)
    .where(and(eq(ticketMessages.ticketId, ticketId), withNotes ? undefined : shown()))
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
): Promise<number> {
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
  return row.id;
}

/** The message a reply is stored under. Null for an answer to the question itself. */
async function parentOf(tx: Tx, ticketId: number, parentId: number | null): Promise<number | null> {
  if (parentId === null) return null;
  const [parent] = await tx
    .select({ id: ticketMessages.id })
    .from(ticketMessages)
    .where(and(eq(ticketMessages.id, parentId), eq(ticketMessages.ticketId, ticketId), shown()));
  if (!parent) throw new ParentGone();
  const [question] = await tx
    .select({ id: ticketMessages.id })
    .from(ticketMessages)
    .where(eq(ticketMessages.ticketId, ticketId))
    .orderBy(asc(ticketMessages.id))
    .limit(1);
  return parent.id === question.id ? null : parent.id;
}

/** Adds the reply to a ticket the caller has locked, and moves the status. Null if replies are closed. */
export async function addReply(
  tx: Tx,
  ticket: Ticket,
  author: Author,
  body: string,
  files: { ids: string[]; uploader: string } | null,
  parentId: number | null,
): Promise<Saved | null> {
  // Another customer's reply is neither the team's answer nor the asker's follow-up, so the queue stays as it is.
  const status = author.kind === "member" ? (ticket.status === "closed" ? null : ticket.status) : statusAfterReply(ticket.status, author.kind);
  if (!status) return null;
  const messageId = await addMessage(
    tx,
    { ticketId: ticket.id, authorKind: author.kind, authorId: author.id, authorName: author.name, body, parentId: await parentOf(tx, ticket.id, parentId) },
    files,
  );
  if (author.kind !== "member") {
    await tx.update(tickets).set({ status, solvedAt: null, updatedAt: new Date() }).where(eq(tickets.id, ticket.id));
  }
  return { ...ticket, status, messageId };
}
