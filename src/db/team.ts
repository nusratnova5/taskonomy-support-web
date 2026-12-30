/** Who is on the support team. Callers must have checked that the actor is an admin. */
import { and, eq, getTableColumns, sql } from "drizzle-orm";
import type { TeamPage } from "@/lib/team/pages";
import type { AgentRole } from "./agents";
import type { Database, Tx } from "./client";
import { normalizeEmail } from "./email";
import { agents, auditLog, ticketMessages, users } from "./schema";
import type { Scope } from "./scope";

export type TeamResult = { ok: true; /** A new row, not a change to someone already on the team. */ created?: boolean; /** They already have a confirmed account. */ joined?: boolean } | { error: string };
const LAST_ADMIN = "There must be at least one admin.";

/** With the name on their account, which is null until they have signed up. `joined` is true once they have a confirmed account: only then does the role work. */
export const listTeam = (db: Database) =>
  db
    .select({ ...getTableColumns(agents), name: users.name, joined: sql<boolean>`coalesce(${users.emailVerified}, false)` })
    .from(agents)
    .leftJoin(users, eq(users.email, agents.email))
    .orderBy(agents.email);

/** True if this address has a confirmed account. */
export async function hasAccount(db: Database | Tx, address: string) {
  const [row] = await db.select({ id: users.id }).from(users).where(and(eq(users.email, normalizeEmail(address)), eq(users.emailVerified, true)));
  return Boolean(row);
}

/** True if taking admin rights from `email` would leave nobody with them. */
async function isLastAdmin(tx: Tx, email: string) {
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
    const [existing] = await tx.select({ email: agents.email }).from(agents).where(eq(agents.email, email));
    await tx
      .insert(agents)
      // Someone new starts with nothing unread.
      .values({ email, role, scope, pages, unreadAfter: sql`(select coalesce(max(m.id), 0) from ${ticketMessages} m)` })
      .onConflictDoUpdate({ target: agents.email, set: { role, ...(scope && { scope }), ...(pages && { pages }) } });
    await tx.insert(auditLog).values({ actor, action: `set team role ${role}${scope ? `, tickets: ${scope}` : ""}${pages ? `, pages: ${pages.join(" ") || "none"}` : ""}`, target: email });
    return { ok: true as const, created: !existing, joined: await hasAccount(tx, email) };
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
