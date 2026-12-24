/** Ticket tags. Callers must have checked that the actor is on the team (an admin to rename or delete). */
import { asc, count, eq, inArray, and, sql } from "drizzle-orm";
import { withoutNul } from "@/lib/text";
import type { Database } from "./client";
import { auditLog, tags, tickets, ticketTags } from "./schema";
import { visible, type Reach } from "./scope";

export type Tag = { id: number; name: string };
export const MAX_TAG = 30;

export function cleanTag(name: string): string | null {
  const tidy = withoutNul(name).trim().replace(/\s+/g, " ");
  return tidy && tidy.length <= MAX_TAG ? tidy : null;
}

const named = (name: string) => sql`lower(${tags.name}) = lower(${name})`;

/** `added` is how many tickets did not have the tag before. Null, and nothing saved, if the name is not usable or `who` can open none of the tickets. */
export async function addTag(db: Database, who: Reach, ticketIds: number[], name: string): Promise<(Tag & { added: number }) | null> {
  const tidy = cleanTag(name);
  if (!tidy || !ticketIds.length) return null;
  return db.transaction(async (tx) => {
    const found = await tx.select({ id: tickets.id }).from(tickets).where(and(inArray(tickets.id, ticketIds), visible(who)));
    if (!found.length) return null;
    await tx.insert(tags).values({ name: tidy }).onConflictDoNothing();
    const [tag] = await tx.select({ id: tags.id, name: tags.name }).from(tags).where(named(tidy));
    const added = await tx
      .insert(ticketTags)
      .values(found.map(({ id }) => ({ ticketId: id, tagId: tag.id })))
      .onConflictDoNothing()
      .returning({ ticketId: ticketTags.ticketId });
    if (added.length) {
      await tx.insert(auditLog).values(added.map((row) => ({ actor: who.email, action: `ticket: tag ${tag.name}`, target: String(row.ticketId) })));
    }
    return { ...tag, added: added.length };
  });
}

/** Says how many tickets lost the tag. */
export async function removeTag(db: Database, who: Reach, ticketIds: number[], tagId: number) {
  if (!ticketIds.length) return 0;
  return db.transaction(async (tx) => {
    const [tag] = await tx.select({ name: tags.name }).from(tags).where(eq(tags.id, tagId));
    if (!tag) return 0;
    const removed = await tx
      .delete(ticketTags)
      .where(
        and(
          eq(ticketTags.tagId, tagId),
          inArray(ticketTags.ticketId, ticketIds),
          inArray(ticketTags.ticketId, db.select({ id: tickets.id }).from(tickets).where(visible(who))),
        ),
      )
      .returning({ ticketId: ticketTags.ticketId });
    if (removed.length) {
      await tx.insert(auditLog).values(removed.map((row) => ({ actor: who.email, action: `ticket: untag ${tag.name}`, target: String(row.ticketId) })));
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

/** Moves every ticket of `fromId` onto `intoId`, then removes `fromId`. Says how many tickets were moved, or null if either tag is gone. */
export async function mergeTags(db: Database, actor: string, fromId: number, intoId: number): Promise<number | null> {
  if (fromId === intoId) return null;
  return db.transaction(async (tx) => {
    const found = await tx.select({ id: tags.id, name: tags.name }).from(tags).where(inArray(tags.id, [fromId, intoId])).for("update");
    const from = found.find((t) => t.id === fromId);
    const into = found.find((t) => t.id === intoId);
    if (!from || !into) return null;
    // A ticket that has both tags simply keeps the one.
    const moved = await tx
      .insert(ticketTags)
      .select(tx.select({ ticketId: ticketTags.ticketId, tagId: sql<number>`${intoId}`.as("tag_id") }).from(ticketTags).where(eq(ticketTags.tagId, fromId)))
      .onConflictDoNothing()
      .returning({ ticketId: ticketTags.ticketId });
    // Its remaining links go with it.
    await tx.delete(tags).where(eq(tags.id, fromId));
    await tx.insert(auditLog).values({ actor, action: `merge tag ${from.name} into`, target: into.name });
    return moved.length;
  });
}
