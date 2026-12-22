import { and, inArray, isNull, lt } from "drizzle-orm";
import { dropUnsent } from "./attachments";
import type { Database } from "./client";
import { chats, guestLinks, rateEvents, searchLog, sessions, verifications } from "./schema";
import { closeStale } from "./tickets";

const DAY = 86_400_000;
const SEARCH_LOG_DAYS = 90;
const CHAT_DAYS = 30;

/** Daily tidy-up. Returns the keys of files whose records were removed. */
export async function housekeeping(db: Database, now = new Date()): Promise<string[]> {
  await closeStale(db, now);
  await db.delete(sessions).where(lt(sessions.expiresAt, now));
  await db.delete(verifications).where(lt(verifications.expiresAt, now));
  await db.delete(guestLinks).where(lt(guestLinks.expiresAt, now));
  await db.delete(searchLog).where(lt(searchLog.createdAt, new Date(now.getTime() - SEARCH_LOG_DAYS * DAY)));
  // Chats the assistant dealt with, or that were closed, and that never became a ticket. Messages go with them.
  await db
    .delete(chats)
    .where(and(isNull(chats.ticketId), inArray(chats.status, ["ai", "closed"]), lt(chats.lastMessageAt, new Date(now.getTime() - CHAT_DAYS * DAY))));
  await db.delete(rateEvents).where(lt(rateEvents.createdAt, new Date(now.getTime() - DAY)));
  return dropUnsent(db, new Date(now.getTime() - DAY));
}
