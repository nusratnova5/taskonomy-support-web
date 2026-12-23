/** Which tickets and messages a person may see. Everything that reads or changes a ticket goes through here. */
import { and, eq, isNull, not, sql, type SQL } from "drizzle-orm";
import { normalizeEmail } from "./email";
import { ticketMessages, tickets, users } from "./schema";

export type Scope = "all" | "assigned";

/** Who is acting. Admins are always "all", whatever their row says. */
export type Reach = { email: string; scope: Scope };

export const reach = (agent: { email: string; role: "agent" | "admin"; scope: Scope }): Reach => ({
  email: normalizeEmail(agent.email),
  scope: agent.role === "admin" ? "all" : agent.scope,
});

/** A condition for the `where` of any ticket query; undefined when nothing is hidden. */
export const visible = (who: Reach): SQL | undefined => (who.scope === "all" ? undefined : eq(tickets.assignee, who.email));

/** Tickets anyone may read: public, and asked by someone who is not blocked. */
export const onForum = (): SQL =>
  and(eq(tickets.visibility, "public"), sql`not exists (select 1 from ${users} u where u.id = ${tickets.requesterId} and u.blocked_at is not null)`)!;

/** Messages customers may read: no team notes, nothing removed, nothing by another customer who is blocked. */
export const shown = (): SQL =>
  and(
    eq(ticketMessages.internal, false),
    isNull(ticketMessages.removedAt),
    not(sql`(${ticketMessages.authorKind} = 'member' and exists (select 1 from ${users} u where u.id = ${ticketMessages.authorId} and u.blocked_at is not null))`),
  )!;
