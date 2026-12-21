/** Ticket tags. Callers must have checked that the actor is on the team (an admin to rename or delete). */
import { asc, count, eq, inArray, and, sql } from "drizzle-orm";
import type { Database } from "./client";
import { auditLog, tags, tickets, ticketTags } from "./schema";

export type Tag = { id: number; name: string };
export const MAX_TAG = 30;

export function cleanTag(name: string): string | null {
  const tidy = name.replaceAll("\0", "").trim().replace(/\s+/g, " ");
  return tidy && tidy.length <= MAX_TAG ? tidy : null;
}

const named = (name: string) => sql`lower(${tags.name}) = lower(${name})`;

/** `added` is how many tickets did not have the tag before. */
export async function addTag(db: Database, actor: string, ticketIds: number[], name: string): Promise<(Tag & { added: number }) | null> {
  const tidy = cleanTag(name);
  if (!tidy || !ticketIds.length) return null;
  return db.transaction(async (tx) => {
    await tx.insert(tags).values({ name: tidy }).onConflictDoNothing();
    const [tag] = await tx.select({ id: tags.id, name: tags.name }).from(tags).where(named(tidy));
    const found = await tx.select({ id: tickets.id }).from(tickets).where(inArray(tickets.id, ticketIds));
    let count = 0;
    if (found.length) {
      const added = await tx
        .insert(ticketTags)
        .values(found.map(({ id }) => ({ ticketId: id, tagId: tag.id })))
        .onConflictDoNothing()
        .returning({ ticketId: ticketTags.ticketId });
      count = added.length;
      if (added.length) {
        await tx.insert(auditLog).values(added.map((row) => ({ actor, action: `ticket: tag ${tag.name}`, target: String(row.ticketId) })));
      }
    }
    return { ...tag, added: count };
  });
}

/** Says how many tickets lost the tag. */
export async function removeTag(db: Database, actor: string, ticketIds: number[], tagId: number) {
  if (!ticketIds.length) return 0;
  return db.transaction(async (tx) => {
    const [tag] = await tx.select({ name: tags.name }).from(tags).where(eq(tags.id, tagId));
    if (!tag) return 0;
    const removed = await tx
      .delete(ticketTags)
      .where(and(eq(ticketTags.tagId, tagId), inArray(ticketTags.ticketId, ticketIds)))
      .returning({ ticketId: ticketTags.ticketId });
    if (removed.length) {
      await tx.insert(auditLog).values(removed.map((row) => ({ actor, action: `ticket: untag ${tag.name}`, target: String(row.ticketId) })));
    }
    return removed.length;
  });
}

export const listTags = (db: Database) =>
  db
    .select({ id: tags.id, name: tags.name, uses: count(ticketTags.ticketId) })
    .from(tags)
    .leftJoin(ticketTags, eq(ticketTags.tagId, tags.id))
    .groupBy(tags.id)
    .orderBy(asc(sql`lower(${tags.name})`));

export async function tagsFor(db: Database, ticketIds: number[]): Promise<Map<number, Tag[]>> {
  const map = new Map<number, Tag[]>();
  if (!ticketIds.length) return map;
  const rows = await db
    .select({ ticketId: ticketTags.ticketId, id: tags.id, name: tags.name })
    .from(ticketTags)
    .innerJoin(tags, eq(tags.id, ticketTags.tagId))
    .where(inArray(ticketTags.ticketId, ticketIds))
    .orderBy(asc(sql`lower(${tags.name})`));
  for (const { ticketId, ...tag } of rows) map.set(ticketId, [...(map.get(ticketId) ?? []), tag]);
  return map;
}

/** False if the name is not usable or belongs to another tag. */
export async function renameTag(db: Database, actor: string, tagId: number, name: string): Promise<boolean> {
  const tidy = cleanTag(name);
  if (!tidy) return false;
  return db.transaction(async (tx) => {
    const [other] = await tx.select({ id: tags.id }).from(tags).where(named(tidy));
    if (other && other.id !== tagId) return false;
    const renamed = await tx.update(tags).set({ name: tidy }).where(eq(tags.id, tagId)).returning({ id: tags.id });
    if (!renamed.length) return false;
    await tx.insert(auditLog).values({ actor, action: "rename tag", target: tidy });
    return true;
  });
}

export async function deleteTag(db: Database, actor: string, tagId: number) {
  const [gone] = await db.delete(tags).where(eq(tags.id, tagId)).returning({ name: tags.name });
  if (gone) await db.insert(auditLog).values({ actor, action: "delete tag", target: gone.name });
}
