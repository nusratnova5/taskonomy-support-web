import { and, eq, gt, lt, sql } from "drizzle-orm";
import { DAY } from "@/lib/dates";
import type { Database } from "./client";
import { rateEvents } from "./schema";

/** True, and counted, if `key` has had fewer than `limit` events in the window. */
export async function hit(db: Database, key: string, limit: number, windowMs: number): Promise<boolean> {
  return db.transaction(async (tx) => {
    // One caller per key at a time, so parallel requests cannot all slip under the limit.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${key}))`);
    const since = new Date(Date.now() - windowMs);
    await tx.delete(rateEvents).where(lt(rateEvents.createdAt, new Date(Date.now() - DAY)));
    const used = await tx.$count(rateEvents, and(eq(rateEvents.key, key), gt(rateEvents.createdAt, since)));
    if (used >= limit) return false;
    await tx.insert(rateEvents).values({ key });
    return true;
  });
}
