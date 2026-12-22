/** Who is on the support team. Callers must have checked that the actor is an admin. */
import { eq, sql } from "drizzle-orm";
import type { AgentRole } from "./agents";
import type { Database } from "./client";
import { normalizeEmail } from "./email";
import { agents, auditLog } from "./schema";
import type { TeamPage } from "@/lib/team/pages";
import type { Scope } from "./scope";

export type TeamResult = { ok: true } | { error: string };
const LAST_ADMIN = "There must be at least one admin.";

export const listTeam = (db: Database) => db.select().from(agents).orderBy(agents.email);

/** True if taking admin rights from `email` would leave nobody with them. */
async function isLastAdmin(tx: Parameters<Parameters<Database["transaction"]>[0]>[0], email: string) {
  // Locked, so two admins cannot remove each other at the same moment.
  const admins = await tx.select({ email: agents.email }).from(agents).where(eq(agents.role, "admin")).for("update");
  return admins.length === 1 && admins[0].email === email;
}

/** `scope` is left as it was when not given; a new member starts with everything. */
export async function saveMember(db: Database, actor: string, address: string, role: AgentRole, scope?: Scope, pages?: TeamPage[]): Promise<TeamResult> {
  const email = normalizeEmail(address);
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('support-team'))`);
    if (role !== "admin" && (await isLastAdmin(tx, email))) return { error: LAST_ADMIN };
    await tx
      .insert(agents)
      .values({ email, role, scope, pages })
      .onConflictDoUpdate({ target: agents.email, set: { role, ...(scope && { scope }), ...(pages && { pages }) } });
    await tx.insert(auditLog).values({ actor, action: `set team role ${role}${scope ? `, tickets: ${scope}` : ""}${pages ? `, pages: ${pages.join(" ") || "none"}` : ""}`, target: email });
    return { ok: true as const };
  });
}

export async function removeMember(db: Database, actor: string, address: string): Promise<TeamResult> {
  const email = normalizeEmail(address);
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('support-team'))`);
    if (await isLastAdmin(tx, email)) return { error: LAST_ADMIN };
    const removed = await tx.delete(agents).where(eq(agents.email, email)).returning({ email: agents.email });
    if (!removed.length) return { error: "That address is not on the team." };
    await tx.insert(auditLog).values({ actor, action: "remove from team", target: email });
    return { ok: true as const };
  });
}
