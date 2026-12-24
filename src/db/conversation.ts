/** Shared by the customer and team queries. */
import { and, asc, count, eq, inArray, isNull } from "drizzle-orm";
import { statusAfterReply } from "@/lib/tickets/rules";
import type { Database, Tx } from "./client";
import { attachments, messageLikes, ticketMessages, tickets, users } from "./schema";
import { shown } from "./scope";

/** A reply that was not saved, with a reason the writer can be shown. */
class Refused extends Error {}

class FilesGone extends Refused {
  constructor() {
    super("Some files are no longer there. Attach the files again.");
  }
}

export class TopicGone extends Refused {
  constructor() {
    super("That topic no longer exists. Choose another one.");
  }
}

export class ParentGone extends Refused {
  constructor() {
    super("The reply you are answering is no longer there.");
  }
}

/** Waits for a change. A refusal comes back as the message to show; any other error is thrown as usual. */
export async function orRefusal<T>(change: Promise<T>): Promise<{ saved: T } | { error: string }> {
  try {
    return { saved: await change };
  } catch (error) {
    if (error instanceof Refused) return { error: error.message };
    throw error;
  }
}

export type Ticket = typeof tickets.$inferSelect;
/** "customer" asked the question; "member" is another customer on the forum. */
export type Author = { kind: "customer" | "agent" | "member"; id: string | null; name: string };
/** The ticket after a reply, and the reply itself. */
export type Saved = Ticket & { messageId: number };

/** For the team only: it brings notes and removed replies too. Customers read through thread.ts. */
export async function loadMessages(db: Database, ticketId: number) {
  const messages = await db
    .select()
    .from(ticketMessages)
    .where(eq(ticketMessages.ticketId, ticketId))
    .orderBy(asc(ticketMessages.id));
  const ids = messages.map((message) => message.id);
  const [files, likes] = await Promise.all([
    ids.length
      ? db
          .select({ id: attachments.id, messageId: attachments.messageId, fileName: attachments.fileName, size: attachments.size })
          .from(attachments)
          .where(inArray(attachments.messageId, ids))
      : [],
    ids.length
      ? db
          .select({ messageId: messageLikes.messageId, likes: count() })
          .from(messageLikes)
          .innerJoin(users, eq(messageLikes.userId, users.id))
          .where(and(inArray(messageLikes.messageId, ids), isNull(users.blockedAt)))
          .groupBy(messageLikes.messageId)
      : [],
  ]);
  const filesOf = Map.groupBy(files, (file) => file.messageId);
  const likesOf = new Map(likes.map((row) => [row.messageId, row.likes]));
  return messages.map((message) => ({ ...message, files: filesOf.get(message.id) ?? [], likes: likesOf.get(message.id) ?? 0 }));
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
