/** Team writes for the changelog and status page. Callers must have checked the agent. */
import { and, desc, eq, sql } from "drizzle-orm";
import type { ComponentState, IncidentState } from "@/lib/status/states";
import type { Database } from "./client";
import { change, STALE, type Result } from "./content-admin";
import { changelogEntries, components, incidents, incidentUpdates } from "./schema";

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

export const addComponent = (db: Database, actor: string, name: string) =>
  change(db, actor, "add status part", { "23505": "There is already a part with this name." }, async (tx) => {
    const [{ position }] = await tx.select({ position: sql<number>`coalesce(max(${components.position}), -1) + 1` }).from(components);
    return (await tx.insert(components).values({ name, position }).returning({ id: components.id, target: components.name }))[0];
  });

const MOVED = "Someone else changed this while you were looking. Check it and try again.";

/** `seen` is the state the agent's page showed. */
export const setComponentState = (db: Database, actor: string, id: number, state: ComponentState, seen?: ComponentState) =>
  change(db, actor, `set status ${state}`, {}, async (tx) => {
    const [part] = await tx.select().from(components).where(eq(components.id, id)).for("update");
    if (!part) return undefined;
    if (seen && part.state !== seen) return { error: MOVED };
    await tx.update(components).set({ state, updatedAt: new Date() }).where(eq(components.id, id));
    return { id, target: part.name };
  });

export const deleteComponent = (db: Database, actor: string, id: number) =>
  change(db, actor, "delete status part", {}, async (tx) =>
    (await tx.delete(components).where(eq(components.id, id)).returning({ id: components.id, target: components.name }))[0],
  );

export const openIncident = (db: Database, actor: string, input: { title: string; state: IncidentState; body: string }) =>
  change(db, actor, "open incident", {}, async (tx) => {
    const [row] = await tx
      .insert(incidents)
      .values({ title: input.title, resolvedAt: input.state === "resolved" ? new Date() : null })
      .returning({ id: incidents.id, target: incidents.title });
    await tx.insert(incidentUpdates).values({ incidentId: row.id, state: input.state, body: input.body });
    return row;
  });

/** `seen` is the newest update the agent's page showed. */
export const addIncidentUpdate = (db: Database, actor: string, id: number, state: IncidentState, body: string, seen?: number) =>
  change(db, actor, `incident ${state}`, {}, async (tx) => {
    // The lock makes two posts wait for each other, so the check below holds.
    const [incident] = await tx.select().from(incidents).where(eq(incidents.id, id)).for("update");
    if (!incident) return undefined;
    const [latest] = await tx
      .select({ id: incidentUpdates.id })
      .from(incidentUpdates)
      .where(eq(incidentUpdates.incidentId, id))
      .orderBy(desc(incidentUpdates.id))
      .limit(1);
    if (seen && latest?.id !== seen) return { error: MOVED };
    await tx.update(incidents).set({ resolvedAt: state === "resolved" ? new Date() : null }).where(eq(incidents.id, id));
    await tx.insert(incidentUpdates).values({ incidentId: id, state, body });
    return { id, target: incident.title };
  });

export const deleteIncident = (db: Database, actor: string, id: number) =>
  change(db, actor, "delete incident", {}, async (tx) =>
    (await tx.delete(incidents).where(eq(incidents.id, id)).returning({ id: incidents.id, target: incidents.title }))[0],
  );
