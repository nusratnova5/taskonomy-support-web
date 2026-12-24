import { and, eq, gt, lt, sql } from "drizzle-orm";
import { DAY } from "@/lib/dates";
import type { Database } from "./client";
import { rateEvents } from "./schema";

type Use = { key: string; limit: number; windowMs: number };

/** Counts one event for every key, or for none of them if one has reached its limit. That one is returned. */
export async function firstReached<T extends Use>(db: Database, uses: T[]): Promise<T | undefined> {
  if (!uses.length) return undefined;
  return db.transaction(async (tx) => {
    // One caller per key at a time, so parallel requests cannot all slip under the limit.
    for (const { key } of uses) await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${key}))`);
    await tx.delete(rateEvents).where(lt(rateEvents.createdAt, new Date(Date.now() - DAY)));
    for (const use of uses) {
      const since = new Date(Date.now() - use.windowMs);
      const used = await tx.$count(rateEvents, and(eq(rateEvents.key, use.key), gt(rateEvents.createdAt, since)));
      if (used >= use.limit) return use;
    }
    await tx.insert(rateEvents).values(uses.map(({ key }) => ({ key })));
    return undefined;
  });
}

/** True, and counted, if `key` has had fewer than `limit` events in the window. */
export async function hit(db: Database, key: string, limit: number, windowMs: number): Promise<boolean> {
  return !(await firstReached(db, [{ key, limit, windowMs }]));
}
