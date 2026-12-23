import { and, eq, isNull, lt, sql } from "drizzle-orm";
import type { Database } from "./client";
import { attachments, ticketMessages, tickets } from "./schema";
import { onForum, shown, visible, type Reach } from "./scope";

export const addUpload = (db: Database, file: typeof attachments.$inferInsert) => db.insert(attachments).values(file);

export const removeUpload = (db: Database, id: string) => db.delete(attachments).where(eq(attachments.id, id));

/** Removes everyone's uploads that were never sent. Returns their keys. */
export async function dropUnsent(db: Database, before: Date): Promise<string[]> {
  const rows = await db
    .delete(attachments)
    .where(and(isNull(attachments.messageId), lt(attachments.createdAt, before)))
    .returning({ id: attachments.id });
  return rows.map((r) => r.id);
}

export async function unsentBytes(db: Database, uploader: string): Promise<number> {
  const [row] = await db
    .select({ total: sql<string>`coalesce(sum(${attachments.size}), 0)` })
    .from(attachments)
    .where(and(eq(attachments.uploader, uploader), isNull(attachments.messageId)));
  return Number(row.total);
}

export type Viewer = { agent: Reach } | { userId: string } | { guestTicketId: number };

/** Null unless this viewer may open the file. Unsent uploads are not downloadable. */
export async function fileFor(db: Database, fileId: string, viewer: Viewer) {
  const [row] = await db
    .select({
      id: attachments.id,
      fileName: attachments.fileName,
      contentType: attachments.contentType,
      shown: sql<boolean>`${shown()}`,
      public: sql<boolean>`${onForum()}`,
      requesterId: tickets.requesterId,
      ticketId: tickets.id,
    })
    .from(attachments)
    .innerJoin(ticketMessages, eq(attachments.messageId, ticketMessages.id))
    .innerJoin(tickets, eq(ticketMessages.ticketId, tickets.id))
    .where(eq(attachments.id, fileId));
  if (!row) return null;
  // On the forum, any signed-in person may open what they can read.
  if (row.shown && row.public && !("guestTicketId" in viewer)) return row;
  if ("agent" in viewer) {
    const [open] = await db.select({ id: tickets.id }).from(tickets).where(and(eq(tickets.id, row.ticketId), visible(viewer.agent)));
    return open ? row : null;
  }
  if (!row.shown) return null;
  const allowed = "userId" in viewer ? row.requesterId === viewer.userId : row.ticketId === viewer.guestTicketId;
  return allowed ? row : null;
}
