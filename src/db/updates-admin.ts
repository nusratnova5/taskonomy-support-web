/** Team writes for the changelog. Callers must have checked the agent. */
import { and, desc, eq, sql } from "drizzle-orm";
import type { Database } from "./client";
import { change, STALE, type Result } from "./content-admin";
import { changelogEntries } from "./schema";

export type EntryInput = { id?: number; version?: string; releasedOn: string; title: string; body: string; status: "draft" | "published" };

export const allEntries = (db: Database) =>
  db.select().from(changelogEntries).orderBy(desc(changelogEntries.releasedOn), desc(changelogEntries.id));

export async function saveEntry(db: Database, actor: string, { id, version, ...input }: EntryInput): Promise<Result> {
  const values = { ...input, updatedAt: new Date() };
  return change(db, actor, id ? "update changelog" : "create changelog", {}, async (tx) => {
    const returning = { id: changelogEntries.id, target: changelogEntries.title };
    if (!id) return (await tx.insert(changelogEntries).values(values).returning(returning))[0];
    // JavaScript keeps milliseconds only.
    const unchanged = version ? sql`date_trunc('milliseconds', ${changelogEntries.updatedAt}) = ${version}::timestamptz` : undefined;
    const [row] = await tx.update(changelogEntries).set(values).where(and(eq(changelogEntries.id, id), unchanged)).returning(returning);
    if (row) return row;
    return (await tx.$count(changelogEntries, eq(changelogEntries.id, id))) ? { error: STALE } : undefined;
  });
}

export const deleteEntry = (db: Database, actor: string, id: number) =>
  change(db, actor, "delete changelog", {}, async (tx) =>
    (await tx.delete(changelogEntries).where(eq(changelogEntries.id, id)).returning({ id: changelogEntries.id, target: changelogEntries.title }))[0],
  );
