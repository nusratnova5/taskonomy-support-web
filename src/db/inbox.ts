/** Reads for the team inbox. Callers must have checked that the reader is on the team. */
import { and, asc, desc, eq, exists, ilike, inArray, isNull, like, ne, or, sql, type SQL } from "drizzle-orm";
import { PAGE_SIZE, VIEWS, type InboxQuery, type View } from "@/lib/tickets/inbox";
import type { Database } from "./client";
import { auditLog, ticketMessages, tickets, ticketTags, topics } from "./schema";
import { visible, type Reach } from "./scope";
import { contains } from "./like";
import { tagsFor } from "./tags";
import { isUnread } from "./unread";

const active = () => inArray(tickets.status, ["open", "waiting"]);

function inView(view: View, who: Reach): SQL | undefined {
  const me = who.email;
  if (view === "all") return undefined;
  if (view === "unread") return isUnread(who);
  if (view === "mine") return and(eq(tickets.assignee, me), active());
  if (view === "unassigned") return and(isNull(tickets.assignee), active());
  return eq(tickets.status, view);
}

function search(db: Database, q: string): SQL | undefined {
  if (!q) return undefined;
  const pattern = contains(q);
  const number = /^#?([1-9]\d{0,8})$/.exec(q)?.[1];
  return or(
    number ? eq(tickets.id, Number(number)) : undefined,
    ilike(tickets.subject, pattern),
    ilike(tickets.requesterEmail, pattern),
    ilike(tickets.requesterName, pattern),
    exists(
      db.select({ one: sql`1` }).from(ticketMessages).where(and(eq(ticketMessages.ticketId, tickets.id), ilike(ticketMessages.body, pattern))),
    ),
  );
}

const byPriority = sql`case ${tickets.priority} when 'urgent' then 0 when 'normal' then 1 else 2 end`;
const ORDER = {
  queue: [byPriority, asc(tickets.updatedAt), asc(tickets.id)],
  activity: [desc(tickets.updatedAt), desc(tickets.id)],
  newest: [desc(tickets.createdAt), desc(tickets.id)],
};

/** `openId` is the ticket on screen: reading it must not take it out of the unread list under the reader. */
export async function listInbox(db: Database, query: InboxQuery, who: Reach, openId?: number) {
  const limit = query.page * PAGE_SIZE;
  const found = await db
    .select({
      id: tickets.id,
      subject: tickets.subject,
      status: tickets.status,
      priority: tickets.priority,
      assignee: tickets.assignee,
      visibility: tickets.visibility,
      email: tickets.requesterEmail,
      name: tickets.requesterName,
      topic: topics.title,
      // Team only, so the latest note may show too.
      preview: sql<string>`coalesce((select left(m.body, 160) from ${ticketMessages} m where m.ticket_id = ${tickets}.id and m.removed_at is null order by m.id desc limit 1), '')`,
      unread: isUnread(who),
      createdAt: tickets.createdAt,
      updatedAt: tickets.updatedAt,
    })
    .from(tickets)
    .leftJoin(topics, eq(tickets.topicId, topics.id))
    .where(
      and(
        visible(who),
        query.view === "unread" && openId ? or(isUnread(who), eq(tickets.id, openId)) : inView(query.view, who),
        search(db, query.q),
        query.status && eq(tickets.status, query.status),
        query.priority && eq(tickets.priority, query.priority),
        query.visibility && eq(tickets.visibility, query.visibility),
        query.topicId ? eq(tickets.topicId, query.topicId) : undefined,
        query.assignee === "none" ? isNull(tickets.assignee) : query.assignee ? eq(tickets.assignee, query.assignee) : undefined,
        query.tagId
          ? exists(db.select({ one: sql`1` }).from(ticketTags).where(and(eq(ticketTags.ticketId, tickets.id), eq(ticketTags.tagId, query.tagId))))
          : undefined,
      ),
    )
    .orderBy(...ORDER[query.sort])
    .limit(limit + 1);
  const shown = found.slice(0, limit);
  const tags = await tagsFor(db, shown.map((row) => row.id));
  return { rows: shown.map((row) => ({ ...row, tags: tags.get(row.id) ?? [] })), more: found.length > limit };
}

export async function viewCounts(db: Database, who: Reach): Promise<Record<View, number>> {
  const columns = Object.fromEntries(
    VIEWS.map((view) => [view, sql<number>`count(*) filter (where ${inView(view, who) ?? sql`true`})`.mapWith(Number)]),
  ) as Record<View, SQL<number>>;
  const [row] = await db.select(columns).from(tickets).where(visible(who));
  return row;
}

export const customerTickets = (db: Database, email: string, exceptId: number, who: Reach) =>
  db
    .select({ id: tickets.id, subject: tickets.subject, status: tickets.status, updatedAt: tickets.updatedAt })
    .from(tickets)
    .where(and(eq(tickets.requesterEmail, email), ne(tickets.id, exceptId), visible(who)))
    .orderBy(desc(tickets.updatedAt), desc(tickets.id))
    .limit(5);

export const ticketActivity = (db: Database, id: number) =>
  db
    .select({ id: auditLog.id, actor: auditLog.actor, action: auditLog.action, createdAt: auditLog.createdAt })
    .from(auditLog)
    .where(and(eq(auditLog.target, String(id)), like(auditLog.action, "ticket: %")))
    .orderBy(desc(auditLog.id))
    .limit(20);
