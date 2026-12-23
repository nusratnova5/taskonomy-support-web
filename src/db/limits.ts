/** The limits admins set for customers. Callers of `saveLimits` must have checked that the actor is an admin. */
import { desc, eq, like, sql } from "drizzle-orm";
import { LIMIT_KEYS, LIMITS, PERIOD, sayLimit, type LimitKey, type Limits } from "@/lib/limits";
import type { Database } from "./client";
import { hit } from "./rate-limit";
import { auditLog, limits } from "./schema";

export async function readLimits(db: Pick<Database, "select">): Promise<Limits> {
  const rows = await db.select().from(limits);
  return Object.fromEntries(
    LIMIT_KEYS.map((key) => {
      const row = rows.find((candidate) => candidate.key === key);
      return [key, { on: row?.on ?? true, amount: row?.amount ?? LIMITS[key].amount }];
    }),
  ) as Limits;
}

/** Counts one use by this person. The message to show them if they have reached the limit, otherwise null. */
export async function overLimit(db: Database, key: LimitKey, userId: string): Promise<string | null> {
  const [row] = await db.select().from(limits).where(eq(limits.key, key));
  if (row && !row.on) return null;
  const { counter, per, reached, amount: usual } = LIMITS[key];
  const amount = row?.amount ?? usual;
  return (await hit(db, `${counter}:${userId}`, amount, PERIOD[per].ms)) ? null : reached(amount);
}

/** Without an amount, the number stays as it was. */
export async function saveLimits(db: Database, actor: string, changes: Partial<Record<LimitKey, { on: boolean; amount?: number }>>) {
  await db.transaction(async (tx) => {
    // One save at a time, so the history shows what each one really changed.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('customer-limits'))`);
    const before = await readLimits(tx);
    for (const key of LIMIT_KEYS) {
      const change = changes[key];
      if (!change) continue;
      const after = { on: change.on, amount: change.amount ?? before[key].amount };
      if (after.on === before[key].on && after.amount === before[key].amount) continue;
      await tx.insert(limits).values({ key, ...after }).onConflictDoUpdate({ target: limits.key, set: after });
      await tx.insert(auditLog).values({ actor, action: `limit: ${sayLimit(key, before[key])} → ${sayLimit(key, after)}`, target: key });
    }
  });
}

/** The latest changes, for the admin page. */
export async function limitChanges(db: Database) {
  const rows = await db.select().from(auditLog).where(like(auditLog.action, "limit: %")).orderBy(desc(auditLog.id)).limit(10);
  return rows.map((row) => ({ id: row.id, actor: row.actor, key: row.target as LimitKey, change: row.action.slice("limit: ".length), at: row.createdAt }));
}
