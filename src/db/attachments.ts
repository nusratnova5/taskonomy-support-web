import { and, eq, isNull, lt } from "drizzle-orm";
import type { Database } from "./client";
import { attachments, ticketMessages, tickets } from "./schema";

export const addUpload = (db: Database, file: typeof attachments.$inferInsert) => db.insert(attachments).values(file);

/** Removes this person's uploads that were never sent. Returns their keys. */
export async function dropUnsent(db: Database, uploader: string, before: Date): Promise<string[]> {
  const rows = await db
    .delete(attachments)
    .where(and(eq(attachments.uploader, uploader), isNull(attachments.messageId), lt(attachments.createdAt, before)))
    .returning({ id: attachments.id });
  return rows.map((r) => r.id);
}

export type Viewer = { agent: true } | { userId: string } | { guestTicketId: number };

/** Null unless this viewer may open the file. Unsent uploads are not downloadable. */
export async function fileFor(db: Database, fileId: string, viewer: Viewer) {
  const [row] = await db
    .select({
      id: attachments.id,
      fileName: attachments.fileName,
      contentType: attachments.contentType,
      internal: ticketMessages.internal,
      requesterId: tickets.requesterId,
      ticketId: tickets.id,
    })
    .from(attachments)
    .innerJoin(ticketMessages, eq(attachments.messageId, ticketMessages.id))
    .innerJoin(tickets, eq(ticketMessages.ticketId, tickets.id))
    .where(eq(attachments.id, fileId));
  if (!row) return null;
  if ("agent" in viewer) return row;
  if (row.internal) return null;
  const allowed = "userId" in viewer ? row.requesterId === viewer.userId : row.ticketId === viewer.guestTicketId;
  return allowed ? row : null;
}
