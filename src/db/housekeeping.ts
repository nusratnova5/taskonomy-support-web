import { lt } from "drizzle-orm";
import { DAY } from "@/lib/dates";
import { dropUnsent } from "./attachments";
import type { Database } from "./client";
import { guestLinks, rateEvents, searchLog, sessions, verifications } from "./schema";
import { pruneEmailLog } from "./email-log";
import { closeStale } from "./tickets";

const SEARCH_LOG_DAYS = 90;
const EMAIL_LOG_DAYS = 30;

/** Daily tidy-up. Returns the keys of files whose records were removed. */
export async function housekeeping(db: Database, now = new Date()): Promise<string[]> {
  await closeStale(db, now);
  await db.delete(sessions).where(lt(sessions.expiresAt, now));
  await db.delete(verifications).where(lt(verifications.expiresAt, now));
  await db.delete(guestLinks).where(lt(guestLinks.expiresAt, now));
  await db.delete(searchLog).where(lt(searchLog.createdAt, new Date(now.getTime() - SEARCH_LOG_DAYS * DAY)));
  await pruneEmailLog(db, new Date(now.getTime() - EMAIL_LOG_DAYS * DAY));
  await db.delete(rateEvents).where(lt(rateEvents.createdAt, new Date(now.getTime() - DAY)));
  return dropUnsent(db, new Date(now.getTime() - DAY));
}
