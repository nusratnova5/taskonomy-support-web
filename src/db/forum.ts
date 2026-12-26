/**
 * The public forum. Anyone can read what these return, so each one names its columns and starts
 * from `onForum()`. Never cached: a ticket made private must be gone at once.
 */
import { and, count, desc, eq, exists, ilike, inArray, isNotNull, isNull, or, sql, type SQL } from "drizzle-orm";
import { publicName, publicStatus, repliesClosed, type PublicStatus } from "@/lib/forum/public";
import { FORUM_PAGE, type ForumQuery } from "@/lib/forum/query";
import type { Database } from "./client";
import { contains } from "./like";
import { ticketMessages, tickets, topics } from "./schema";
import { onForum, shown } from "./scope";
import { loadThread, type Thread, type ThreadSort } from "./thread";

type Said = { name: string; at: Date } | null;
export type ForumRow = {
  id: number;
  subject: string;
  topic: string | null;
  status: PublicStatus;
  askedBy: string;
  createdAt: Date;
  /** The latest reply from the team, and from a customer. */
  answered: Said;
  replied: Said;
  /** Replies so far, not counting the question. */
  replyCount: number;
  /** The start of the question itself, as plain text. */
  snippet: string;
};

/** The same split as `publicStatus`, as conditions. */
const WITH_STATUS: Record<PublicStatus, () => SQL | undefined> = {
  open: () => eq(tickets.status, "open"),
  answered: () => eq(tickets.status, "waiting"),
  solved: () => or(eq(tickets.status, "solved"), and(eq(tickets.status, "closed"), isNotNull(tickets.solvedAt))),
  closed: () => and(eq(tickets.status, "closed"), isNull(tickets.solvedAt)),
};

/** Only what the public can read. The team's inbox search also looks in notes and addresses, so it is not shared. */
function search(db: Database, q: string): SQL | undefined {
  if (!q) return undefined;
  const pattern = contains(q);
  return or(
    ilike(tickets.subject, pattern),
    exists(
      db
        .select({ one: sql`1` })
        .from(ticketMessages)
        .where(and(eq(ticketMessages.ticketId, tickets.id), shown(), ilike(ticketMessages.body, pattern))),
    ),
  );
}

export async function listForum(db: Database, query: ForumQuery, size = FORUM_PAGE): Promise<{ rows: ForumRow[]; more: boolean }> {
  const limit = query.page * size;
  const lastActivity = db
    .select({ at: sql`max(${ticketMessages.createdAt})` })
    .from(ticketMessages)
    .where(and(eq(ticketMessages.ticketId, tickets.id), shown()));
  const found = await db
    .select({
      id: tickets.id,
      subject: tickets.subject,
      topic: topics.title,
      status: tickets.status,
      solvedAt: tickets.solvedAt,
      requesterName: tickets.requesterName,
      createdAt: tickets.createdAt,
    })
    .from(tickets)
    .leftJoin(topics, eq(tickets.topicId, topics.id))
    .where(
      and(
        onForum(),
        search(db, query.q),
        query.status && WITH_STATUS[query.status](),
        query.topicId ? eq(tickets.topicId, query.topicId) : undefined,
      ),
    )
    .orderBy(query.sort === "newest" ? desc(tickets.createdAt) : sql`(${lastActivity}) desc`, desc(tickets.id))
    .limit(limit + 1);
  const page = found.slice(0, limit);
  const ids = page.map((row) => row.id);
  const [said, extra] = await Promise.all([latestReplies(db, ids), counts(db, ids)]);
  return {
    rows: page.map((row) => ({
      id: row.id,
      subject: row.subject,
      topic: row.topic,
      status: publicStatus(row),
      askedBy: publicName(row.requesterName, "customer"),
      createdAt: row.createdAt,
      answered: said(row.id, true),
      replied: said(row.id, false),
      replyCount: extra.get(row.id)?.replies ?? 0,
      snippet: extra.get(row.id)?.snippet ?? "",
    })),
    more: found.length > limit,
  };
}

/** How many replies each question has, and how it begins. Only messages the public can read. */
async function counts(db: Database, ids: number[]) {
  const result = new Map<number, { replies: number; snippet: string }>();
  if (!ids.length) return result;
  const [totals, firsts] = await Promise.all([
    db.select({ ticketId: ticketMessages.ticketId, n: count() }).from(ticketMessages).where(and(inArray(ticketMessages.ticketId, ids), shown())).groupBy(ticketMessages.ticketId),
    db
      .selectDistinctOn([ticketMessages.ticketId], { ticketId: ticketMessages.ticketId, body: sql<string>`left(${ticketMessages.body}, 400)` })
      .from(ticketMessages)
      .where(and(inArray(ticketMessages.ticketId, ids), shown()))
      .orderBy(ticketMessages.ticketId, ticketMessages.id),
  ]);
  for (const id of ids) {
    const total = totals.find((row) => row.ticketId === id)?.n ?? 0;
    const body = firsts.find((row) => row.ticketId === id)?.body ?? "";
    result.set(id, { replies: Math.max(total - 1, 0), snippet: plain(body) });
  }
  return result;
}

/** A line of plain text from a message that may hold links, lists and emphasis. */
function plain(body: string) {
  return body
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_>#~]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);
}

async function latestReplies(db: Database, ids: number[]) {
  const fromTeam = sql<boolean>`(${ticketMessages.authorKind} = 'agent')`;
  const rows = ids.length
    ? await db
        .selectDistinctOn([ticketMessages.ticketId, fromTeam], {
          ticketId: ticketMessages.ticketId,
          fromTeam,
          kind: ticketMessages.authorKind,
          name: ticketMessages.authorName,
          at: ticketMessages.createdAt,
        })
        .from(ticketMessages)
        .where(
          and(
            inArray(ticketMessages.ticketId, ids),
            shown(),
            // The first message is the question, not a reply.
            sql`${ticketMessages.id} > (select min(q.id) from ${ticketMessages} q where q.ticket_id = ${ticketMessages.ticketId})`,
          ),
        )
        .orderBy(ticketMessages.ticketId, fromTeam, desc(ticketMessages.id))
    : [];
  return (id: number, team: boolean): Said => {
    const row = rows.find((r) => r.ticketId === id && r.fromTeam === team);
    return row ? { name: publicName(row.name, row.kind), at: row.at } : null;
  };
}

/** Whether a ticket has a page on the forum. */
export async function isPublic(db: Database, id: number): Promise<boolean> {
  return (await db.$count(tickets, and(eq(tickets.id, id), onForum()))) > 0;
}

const teamReplies = (db: Database) =>
  db
    .select({ one: sql`1` })
    .from(ticketMessages)
    .where(and(eq(ticketMessages.ticketId, tickets.id), eq(ticketMessages.authorKind, "agent"), shown()));

type ForumTicket = {
  id: number;
  subject: string;
  topic: string | null;
  status: PublicStatus;
  createdAt: Date;
  /** No more replies. */
  closed: boolean;
  /** The reader asked it. */
  mine: boolean;
  /** Search engines may list it. */
  teamAnswered: boolean;
  thread: Thread;
};

/** Null for a private ticket, a blocked person's and one that never existed: the three look the same. */
export async function getForumTicket(db: Database, id: number, userId: string | null, sort: ThreadSort): Promise<ForumTicket | null> {
  const [ticket] = await db
    .select({
      id: tickets.id,
      subject: tickets.subject,
      topic: topics.title,
      status: tickets.status,
      solvedAt: tickets.solvedAt,
      requesterId: tickets.requesterId,
      createdAt: tickets.createdAt,
      teamAnswered: sql<boolean>`${exists(teamReplies(db))}`,
    })
    .from(tickets)
    .leftJoin(topics, eq(tickets.topicId, topics.id))
    .where(and(eq(tickets.id, id), onForum()));
  if (!ticket) return null;
  return {
    id: ticket.id,
    subject: ticket.subject,
    topic: ticket.topic,
    status: publicStatus(ticket),
    createdAt: ticket.createdAt,
    closed: repliesClosed(ticket, new Date()),
    mine: userId !== null && ticket.requesterId === userId,
    teamAnswered: ticket.teamAnswered,
    thread: await loadThread(db, ticket.id, { userId, files: userId !== null }, { shortNames: true, sort }),
  };
}

/** For the sitemap: only tickets the team has answered. */
export async function forumPaths(db: Database): Promise<string[]> {
  const rows = await db.select({ id: tickets.id }).from(tickets).where(and(onForum(), exists(teamReplies(db)))).orderBy(tickets.id);
  return rows.map((row) => `/community/${row.id}`);
}
