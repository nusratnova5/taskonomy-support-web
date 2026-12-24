/** What each person on the team has not read yet. Callers must have checked that the reader is on the team. */
import { and, eq, sql, type SQL } from "drizzle-orm";
import type { Database } from "./client";
import { agents, ticketMessages, ticketReads, tickets, users } from "./schema";
import { visible, type Reach } from "./scope";

/** A condition on `tickets`: a customer wrote something this person has not seen. Their own messages do not count. */
export const isUnread = (who: Reach): SQL<boolean> => sql<boolean>`exists (
  select 1 from ${ticketMessages} m
  where m.ticket_id = ${tickets}.id
    and m.author_kind <> 'agent'
    and m.removed_at is null
    and m.author_id is distinct from (select u.id from ${users} u where u.email = ${who.email})
    and m.id > greatest(
      (select a.unread_after from ${agents} a where a.email = ${who.email}),
      (select r.message_id from ${ticketReads} r where r.agent_email = ${who.email} and r.ticket_id = ${tickets}.id)
    )
)`;

export async function ticketUnread(db: Database, id: number, who: Reach): Promise<boolean> {
  return (await db.$count(tickets, and(eq(tickets.id, id), visible(who), isUnread(who)))) > 0;
}

/** Remembers that they saw the ticket up to this message. False when they may not open it. */
export async function markRead(db: Database, who: Reach, id: number, upTo: number): Promise<boolean> {
  const [ticket] = await db.select({ id: tickets.id }).from(tickets).where(and(eq(tickets.id, id), visible(who)));
  if (!ticket) return false;
  await db
    .insert(ticketReads)
    .values({
      agentEmail: who.email,
      ticketId: id,
      // Never past the newest message there is, or later replies would arrive already read.
      messageId: sql`(select coalesce(max(m.id), 0) from ${ticketMessages} m where m.ticket_id = ${id} and m.id <= ${upTo})`,
    })
    // Two tabs can report out of order.
    .onConflictDoUpdate({
      target: [ticketReads.agentEmail, ticketReads.ticketId],
      set: { messageId: sql`greatest(${ticketReads.messageId}, excluded.message_id)` },
    });
  return true;
}

export type Pulse = { unread: number; stamp: string };

/** How many tickets are unread, and a stamp that differs once the inbox has something new to show. */
export async function inboxPulse(db: Database, who: Reach): Promise<Pulse> {
  const [row] = await db
    .select({
      unread: sql<number>`count(*) filter (where ${isUnread(who)})`.mapWith(Number),
      stamp: sql<string>`concat_ws('-', count(*), extract(epoch from max(${tickets.updatedAt})), max((select max(m.id) from ${ticketMessages} m where m.ticket_id = ${tickets}.id)))`,
    })
    .from(tickets)
    .where(visible(who));
  return { unread: row.unread, stamp: `${row.unread}-${row.stamp}` };
}
