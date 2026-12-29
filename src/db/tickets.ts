/** Customer and visitor access. Every query names the owner or the link. */
import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, gt, inArray, isNull, lt, sql } from "drizzle-orm";
import { DAY } from "@/lib/dates";
import { clip } from "@/lib/text";
import { CLOSE_AFTER_DAYS, GUEST_LINK_DAYS, type Priority, type Visibility } from "@/lib/tickets/rules";
import type { Database } from "./client";
import { addMessage, addReply, TopicGone, type Saved, type Ticket } from "./conversation";
import { normalizeEmail } from "./email";
import { guestLinks, ticketMessages, tickets, topics } from "./schema";

export const MY_TICKETS_PAGE = 10;

type Person = { id: string; email: string; name: string | null };

const owned = (userId: string, id: number) => and(eq(tickets.id, id), eq(tickets.requesterId, userId));
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function closeStale(db: Database, now = new Date()) {
  await db
    .update(tickets)
    .set({ status: "closed", updatedAt: now })
    .where(and(eq(tickets.status, "solved"), lt(tickets.solvedAt, new Date(now.getTime() - CLOSE_AFTER_DAYS * DAY))));
}

/** Locks the topic, so it cannot be deleted before the ticket is saved. */
async function holdTopic(tx: Pick<Database, "select">, id: number) {
  const found = await tx.select({ id: topics.id }).from(topics).where(eq(topics.id, id)).for("key share");
  if (!found.length) throw new TopicGone();
}

export async function createTicket(
  db: Database,
  who: Person,
  input: { topicId: number | null; subject: string; body: string; priority: Priority; attachments: string[]; visibility?: Visibility },
) {
  return db.transaction(async (tx) => {
    if (input.topicId) await holdTopic(tx, input.topicId);
    const [ticket] = await tx
      .insert(tickets)
      .values({
        requesterId: who.id,
        requesterEmail: normalizeEmail(who.email),
        requesterName: who.name,
        topicId: input.topicId,
        subject: input.subject,
        priority: input.priority,
        visibility: input.visibility ?? "private",
      })
      .returning();
    await addMessage(
      tx,
      { ticketId: ticket.id, authorKind: "customer", authorId: who.id, authorName: who.name ?? who.email, body: input.body },
      { ids: input.attachments, uploader: who.id },
    );
    return ticket;
  });
}

const MY_TICKET_COLUMNS = { id: tickets.id, subject: tickets.subject, status: tickets.status, solvedAt: tickets.solvedAt, visibility: tickets.visibility,
  updatedAt: tickets.updatedAt,
  /** Someone else wrote after the asker last opened it. */
  hasNewReply: sql<boolean>`exists (
    select 1 from ${ticketMessages} m
    where m.ticket_id = ${tickets}.id and m.internal = false and m.removed_at is null
      and m.author_id is distinct from ${tickets.requesterId} and m.id > ${tickets.requesterSeen}
  )`,
};

/** A page at a time, newest first. Tickets that still need someone come before finished ones. */
export async function listMyTickets(db: Database, userId: string, page: number) {
  const size = page * MY_TICKETS_PAGE;
  const found = await db
    .select(MY_TICKET_COLUMNS)
    .from(tickets)
    .where(eq(tickets.requesterId, userId))
    .orderBy(sql`(${tickets.status} in ('open', 'waiting')) desc`, desc(tickets.updatedAt), desc(tickets.id))
    .limit(size + 1);
  const shown = found.slice(0, size);
  return {
    active: shown.filter((ticket) => ticket.status === "open" || ticket.status === "waiting"),
    done: shown.filter((ticket) => ticket.status === "solved" || ticket.status === "closed"),
    more: found.length > size,
  };
}

/** The asker has now read everything on the ticket. Not an update of the ticket: it stays where it is in the lists. */
export async function markMineRead(db: Database, userId: string, id: number) {
  await db
    .update(tickets)
    .set({ requesterSeen: sql`(select coalesce(max(m.id), 0) from ${ticketMessages} m where m.ticket_id = ${id} and m.internal = false)`, updatedAt: sql`${tickets.updatedAt}` })
    .where(owned(userId, id));
}

export async function getMyTicket(db: Database, userId: string, id: number) {
  const [ticket] = await db.select().from(tickets).where(owned(userId, id));
  return ticket ?? null;
}

export async function isMyTicket(db: Database, userId: string, id: number): Promise<boolean> {
  return (await db.$count(tickets, owned(userId, id))) > 0;
}

export async function replyAsCustomer(db: Database, who: Person, id: number, body: string, files: string[], parentId: number | null = null): Promise<Saved | null> {
  return db.transaction(async (tx) => {
    const [ticket] = await tx.select().from(tickets).where(owned(who.id, id)).for("update");
    if (!ticket) return null;
    return addReply(tx, ticket, { kind: "customer", id: who.id, name: who.name ?? who.email }, body, { ids: files, uploader: who.id }, parentId);
  });
}

/** The rating this person gave, for them alone. */
export async function myRating(db: Database, userId: string, id: number): Promise<number | null> {
  const [row] = await db.select({ rating: tickets.rating }).from(tickets).where(owned(userId, id));
  return row?.rating ?? null;
}

export async function rateMyTicket(db: Database, userId: string, id: number, rating: number, comment: string) {
  const rows = await db
    .update(tickets)
    .set({ rating, ratingComment: comment || null })
    .where(and(owned(userId, id), inArray(tickets.status, ["solved", "closed"])))
    .returning({ id: tickets.id });
  return rows.length > 0;
}

/** A new private link to a visitor's request. Only the hash is stored. */
export async function issueGuestLink(db: Database, ticketId: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.insert(guestLinks).values({ tokenHash: hash(token), ticketId, expiresAt: new Date(Date.now() + GUEST_LINK_DAYS * DAY) });
  return token;
}

export async function createGuestTicket(db: Database, input: { name: string; email: string; body: string; topicId?: number | null }) {
  const ticket = await db.transaction(async (tx) => {
    if (input.topicId) await holdTopic(tx, input.topicId);
    const [row] = await tx
      .insert(tickets)
      .values({
        requesterEmail: normalizeEmail(input.email),
        requesterName: input.name,
        topicId: input.topicId,
        subject: `Contact form: ${clip(input.body.replace(/\s+/g, " "), 80)}`,
      })
      .returning();
    await addMessage(tx, { ticketId: row.id, authorKind: "customer", authorName: input.name, body: input.body }, null);
    return row;
  });
  return { ...ticket, token: await issueGuestLink(db, ticket.id) };
}

export async function getGuestTicket(db: Database, token: string, now = new Date()): Promise<Ticket | null> {
  const [row] = await db
    .select({ ticket: tickets })
    .from(guestLinks)
    .innerJoin(tickets, eq(guestLinks.ticketId, tickets.id))
    .where(and(eq(guestLinks.tokenHash, hash(token)), gt(guestLinks.expiresAt, now), isNull(tickets.requesterId)));
  return row?.ticket ?? null;
}

export async function replyAsGuest(db: Database, token: string, body: string, parentId: number | null = null): Promise<Saved | null> {
  const found = await getGuestTicket(db, token);
  if (!found) return null;
  return db.transaction(async (tx) => {
    const [ticket] = await tx.select().from(tickets).where(eq(tickets.id, found.id)).for("update");
    return addReply(tx, ticket, { kind: "customer", id: null, name: ticket.requesterName ?? "Visitor" }, body, null, parentId);
  });
}
