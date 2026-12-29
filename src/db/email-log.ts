import { and, count, desc, eq, gt, lt, max } from "drizzle-orm";
import type { Database } from "./client";
import { emailLog } from "./schema";

export type EmailAttempt = { to: string; subject: string; ok: boolean; attempts: number; error?: string };

const clip = (text: string, length: number) => (text.length > length ? `${text.slice(0, length - 1)}…` : text);

export const logEmail = (db: Database, e: EmailAttempt) =>
  db.insert(emailLog).values({ recipient: clip(e.to, 200), subject: clip(e.subject, 150), status: e.ok ? "sent" : "failed", attempts: e.attempts, error: e.error ? clip(e.error, 300) : null });

/** How sending has gone lately, for the status page. */
export async function emailHealth(db: Database, now = new Date()) {
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const [[recent], latestRows, [lastSent]] = await Promise.all([
    db.select({ failed: count(emailLog.id) }).from(emailLog).where(and(eq(emailLog.status, "failed"), gt(emailLog.createdAt, since))),
    db.select({ status: emailLog.status, error: emailLog.error, at: emailLog.createdAt }).from(emailLog).orderBy(desc(emailLog.createdAt), desc(emailLog.id)).limit(3),
    db.select({ at: max(emailLog.createdAt) }).from(emailLog).where(eq(emailLog.status, "sent")),
  ]);
  const [latest] = latestRows;
  // Three failures in a row, or a refused login, mean the setup is broken. One refused address does not.
  const broken = latest?.status === "failed" && (latestRows.length === 3 && latestRows.every((r) => r.status === "failed") || latest.error?.startsWith("EAUTH") === true);
  return { failedLastDay: recent.failed, latest: latest ?? null, lastSentAt: lastSent.at, broken };
}

export const pruneEmailLog = (db: Database, before: Date) => db.delete(emailLog).where(lt(emailLog.createdAt, before));
