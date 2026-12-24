/** Customer accounts, for the team to look up and, when needed, block. */
import { z } from "zod";
import { and, count, desc, eq, ilike, isNotNull, max, or, sql } from "drizzle-orm";
import type { Database } from "./client";
import { contains } from "./like";
import { agents, auditLog, sessions, tickets, users } from "./schema";
import { visible, type Reach } from "./scope";

export const CUSTOMERS_PER_PAGE = 25;

type CustomerResult = { ok: true } | { error: string };

/** Not team members, and matching the search; the same for every view of the list. */
const customerWhere = (search: string) =>
  and(
    // Team members have accounts too, but they are not customers.
    sql`not exists (select 1 from ${agents} as a where a.email = ${users}.email)`,
    search ? or(ilike(users.email, contains(search)), ilike(users.name, contains(search))) : undefined,
  );

/** Everyone is listed, but only the tickets `who` may see are counted. Past the end, the last page is shown. */
export async function listCustomers(db: Database, { q = "", page: asked = 1, blocked = false }: { q?: string; page?: number; blocked?: boolean }, who: Reach) {
  const search = q.trim().slice(0, 100);
  const base = customerWhere(search);
  const where = blocked ? and(base, isNotNull(users.blockedAt)) : base;
  // Both tabs show their size, so one pass counts everyone and the blocked ones.
  const [counts] = await db
    .select({ all: count(), blocked: count(users.blockedAt) })
    .from(users)
    .where(base);
  const total = blocked ? counts.blocked : counts.all;
  const pages = Math.max(1, Math.ceil(total / CUSTOMERS_PER_PAGE));
  const page = Math.min(asked, pages);
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      createdAt: users.createdAt,
      blockedAt: users.blockedAt,
      tickets: count(tickets.id),
      lastTicketAt: max(tickets.createdAt),
    })
    .from(users)
    .leftJoin(tickets, and(eq(tickets.requesterId, users.id), visible(who)))
    .where(where)
    .groupBy(users.id)
    .orderBy(desc(users.createdAt), users.email)
    .limit(CUSTOMERS_PER_PAGE)
    .offset((page - 1) * CUSTOMERS_PER_PAGE);
  return { rows, total, counts, page, pages };
}

export async function getCustomer(db: Database, id: string, who: Reach) {
  // Not a uuid: no such customer, rather than a database error.
  if (!z.uuid().safeParse(id).success) return null;
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      emailVerified: users.emailVerified,
      twoFactorEnabled: users.twoFactorEnabled,
      blockedAt: users.blockedAt,
      createdAt: users.createdAt,
      teamRole: sql<"agent" | "admin" | null>`(select a.role from ${agents} as a where a.email = ${users}.email)`,
    })
    .from(users)
    .where(eq(users.id, id));
  if (!user) return null;
  // Requests sent from the contact form before they signed up count too.
  const history = await db
    .select({ id: tickets.id, subject: tickets.subject, status: tickets.status, priority: tickets.priority, createdAt: tickets.createdAt, updatedAt: tickets.updatedAt })
    .from(tickets)
    .where(and(or(eq(tickets.requesterId, user.id), eq(tickets.requesterEmail, user.email)), visible(who)))
    .orderBy(desc(tickets.updatedAt))
    .limit(50);
  return { ...user, history };
}

/** Blocking signs the person out everywhere and stops new sign-ins; unblocking lets them back in. Callers must have checked that the actor is an admin. */
export async function setBlocked(db: Database, actor: string, id: string, blocked: boolean): Promise<CustomerResult> {
  return db.transaction(async (tx) => {
    const [user] = await tx.select({ id: users.id, email: users.email, blockedAt: users.blockedAt }).from(users).where(eq(users.id, id)).for("update");
    if (!user) return { error: "That customer no longer exists." };
    if (blocked && (await tx.select({ email: agents.email }).from(agents).where(eq(agents.email, user.email))).length) {
      return { error: "This person is on the team. Remove them from the team first." };
    }
    if (Boolean(user.blockedAt) === blocked) return { ok: true as const };
    await tx.update(users).set({ blockedAt: blocked ? new Date() : null }).where(eq(users.id, id));
    if (blocked) await tx.delete(sessions).where(eq(sessions.userId, id));
    await tx.insert(auditLog).values({ actor, action: blocked ? "block customer" : "unblock customer", target: user.email });
    return { ok: true as const };
  });
}

/** For sign-in: true while the address belongs to a blocked account. */
export async function isBlocked(db: Database, email: string): Promise<boolean> {
  const [row] = await db.select({ blockedAt: users.blockedAt }).from(users).where(eq(users.email, email));
  return Boolean(row?.blockedAt);
}
