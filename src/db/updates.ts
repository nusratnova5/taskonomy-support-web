/** Public reads for the changelog and status page. */
import { and, asc, desc, eq, gt, inArray, isNull, or } from "drizzle-orm";
import { worst } from "@/lib/status/states";
import type { Database } from "./client";
import { changelogEntries, components, incidents, incidentUpdates } from "./schema";

const PAST_DAYS = 90;

export async function listEntries(db: Database) {
  return db
    .select()
    .from(changelogEntries)
    .where(eq(changelogEntries.status, "published"))
    .orderBy(desc(changelogEntries.releasedOn), desc(changelogEntries.id));
}

export async function statusOverview(db: Database) {
  const since = new Date(Date.now() - PAST_DAYS * 86_400_000);
  const [parts, list] = await Promise.all([
    db.select().from(components).orderBy(asc(components.position), asc(components.id)),
    db
      .select()
      .from(incidents)
      .where(or(isNull(incidents.resolvedAt), and(gt(incidents.resolvedAt, since))))
      .orderBy(desc(incidents.createdAt), desc(incidents.id)),
  ]);
  const updates = list.length
    ? await db
        .select()
        .from(incidentUpdates)
        .where(inArray(incidentUpdates.incidentId, list.map((i) => i.id)))
        .orderBy(desc(incidentUpdates.createdAt), desc(incidentUpdates.id))
    : [];
  const full = list.map((incident) => ({ ...incident, updates: updates.filter((u) => u.incidentId === incident.id) }));
  return {
    components: parts,
    overall: worst(parts.map((p) => p.state)),
    active: full.filter((i) => !i.resolvedAt),
    past: full.filter((i) => i.resolvedAt),
  };
}
