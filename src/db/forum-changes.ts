/** What signed-in people do on the forum. Every change checks that the ticket is still public. */
import { aliasedTable, and, count, eq, inArray, isNull, ne, sql, type SQL } from "drizzle-orm";
import type { Database } from "./client";
import { addReply, type Saved } from "./conversation";
import { auditLog, messageLikes, ticketMessages, tickets, users } from "./schema";
import { onForum, shown, visible, type Reach } from "./scope";

/** Another customer's reply. Null when the ticket is not on the forum, or closed: the two look the same. */
export async function replyAsMember(
  db: Database,
  who: { id: string; name: string | null },
  id: number,
  body: string,
  parentId: number | null,
): Promise<Saved | null> {
  return db.transaction(async (tx) => {
    // Locked before it is checked, so the ticket cannot turn private in between.
    const [ticket] = await tx.select().from(tickets).where(and(eq(tickets.id, id), onForum())).for("update");
    if (!ticket) return null;
    return addReply(tx, ticket, { kind: "member", id: who.id, name: who.name || "Taskonomy user" }, body, null, parentId);
  });
}

/** The first message of a ticket. It is not a reply: it cannot be liked or removed. */
const isQuestion = (): SQL => sql`${ticketMessages.id} = (select min(q.id) from ${ticketMessages} q where q.ticket_id = ${ticketMessages.ticketId})`;

/** Sets the like to what is wanted, rather than flipping it, so pressing twice is harmless. Null if it cannot be liked. */
export async function setLike(db: Database, userId: string, messageId: number, on: boolean): Promise<{ likes: number; liked: boolean } | null> {
  const [message] = await db
    .select({ id: ticketMessages.id })
    .from(ticketMessages)
    .innerJoin(tickets, eq(ticketMessages.ticketId, tickets.id))
    .where(and(eq(ticketMessages.id, messageId), onForum(), shown(), sql`${ticketMessages.authorId} is distinct from ${userId}::uuid`, sql`not ${isQuestion()}`));
  if (!message) return null;
  if (on) await db.insert(messageLikes).values({ messageId, userId }).onConflictDoNothing();
  else await db.delete(messageLikes).where(and(eq(messageLikes.messageId, messageId), eq(messageLikes.userId, userId)));
  const [row] = await db
    .select({ likes: count() })
    .from(messageLikes)
    .innerJoin(users, eq(messageLikes.userId, users.id))
    .where(and(eq(messageLikes.messageId, messageId), isNull(users.blockedAt)));
  return { likes: row.likes, liked: on };
}

/** The customer themself, or a team member with what they may reach. */
type Actor = { userId: string; email: string } | { agent: Reach };
const emailOf = (actor: Actor) => ("agent" in actor ? actor.agent.email : actor.email);

/** Takes a customer's reply off the forum. The text is kept for the team. False if this person may not. */
export async function removeReply(db: Database, actor: Actor, messageId: number): Promise<boolean> {
  return db.transaction(async (tx) => {
    // The ticket is locked first, as when replying. The other way round, removing a reply while someone answers it would deadlock.
    const ticketOf = tx.select({ id: ticketMessages.ticketId }).from(ticketMessages).where(eq(ticketMessages.id, messageId));
    await tx.select({ id: tickets.id }).from(tickets).where(inArray(tickets.id, ticketOf)).for("update");
    const [message] = await tx
      .select({ ticketId: ticketMessages.ticketId })
      .from(ticketMessages)
      .innerJoin(tickets, eq(ticketMessages.ticketId, tickets.id))
      .where(
        and(
          eq(ticketMessages.id, messageId),
          eq(ticketMessages.internal, false),
          isNull(ticketMessages.removedAt),
          ne(ticketMessages.authorKind, "agent"),
          sql`not ${isQuestion()}`,
          // The team can also tidy up after a blocked customer, whose ticket has already left the forum.
          ...("agent" in actor ? [eq(tickets.visibility, "public"), visible(actor.agent)] : [onForum(), eq(ticketMessages.authorId, actor.userId)]),
        ),
      )
      .for("update");
    if (!message) return false;
    await tx.update(ticketMessages).set({ removedAt: new Date() }).where(eq(ticketMessages.id, messageId));
    await tx.insert(auditLog).values({ actor: emailOf(actor), action: `ticket: remove ${messageId}`, target: String(message.ticketId) });
    return true;
  });
}

/** Only the asker puts a private ticket on the forum, again or for the first time. False if it was not private, or not theirs. */
export async function makePublic(db: Database, userId: string, email: string, id: number): Promise<boolean> {
  return db.transaction(async (tx) => {
    const rows = await tx
      .update(tickets)
      .set({ visibility: "public" })
      .where(and(eq(tickets.id, id), eq(tickets.visibility, "private"), eq(tickets.requesterId, userId)))
      .returning({ id: tickets.id });
    if (!rows.length) return false;
    await tx.insert(auditLog).values({ actor: email, action: "ticket: public", target: String(id) });
    return true;
  });
}

/** Public to private, for the asker or the team. False if it was not public, or not theirs. */
export async function makePrivate(db: Database, actor: Actor, id: number): Promise<boolean> {
  return db.transaction(async (tx) => {
    const rows = await tx
      .update(tickets)
      .set({ visibility: "private" })
      .where(and(eq(tickets.id, id), eq(tickets.visibility, "public"), "agent" in actor ? visible(actor.agent) : eq(tickets.requesterId, actor.userId)))
      .returning({ id: tickets.id });
    if (!rows.length) return false;
    await tx.insert(auditLog).values({ actor: emailOf(actor), action: "ticket: private", target: String(id) });
    return true;
  });
}

/** The asker says it is solved, on a public or a private ticket. It closes seven days later, as when the team solves it. */
export async function solveMyTicket(db: Database, userId: string, id: number): Promise<boolean> {
  const now = new Date();
  const rows = await db
    .update(tickets)
    .set({ status: "solved", solvedAt: now, updatedAt: now })
    .where(and(eq(tickets.id, id), eq(tickets.requesterId, userId), inArray(tickets.status, ["open", "waiting"])))
    .returning({ id: tickets.id });
  return rows.length > 0;
}

/**
 * The address of the other customer whose forum reply this message answers. Asked for when the email
 * is sent, so nothing goes out for a ticket that has turned private or a reply that is gone.
 */
export async function replyRecipient(db: Database, messageId: number): Promise<string | null> {
  const answer = aliasedTable(ticketMessages, "answer");
  const [row] = await db
    .select({ email: users.email })
    .from(answer)
    // The plain table is the reply being answered, so `shown()` checks that one.
    .innerJoin(ticketMessages, eq(answer.parentId, ticketMessages.id))
    .innerJoin(tickets, eq(answer.ticketId, tickets.id))
    .innerJoin(users, eq(ticketMessages.authorId, users.id))
    .where(
      and(
        eq(answer.id, messageId),
        isNull(answer.removedAt),
        eq(ticketMessages.authorKind, "member"),
        sql`${answer.authorId} is distinct from ${ticketMessages.authorId}`,
        onForum(),
        shown(),
      ),
    );
  return row?.email ?? null;
}

/** The ticket as an email needs to describe it. */
export async function ticketInfo(db: Database, id: number) {
  const [row] = await db.select().from(tickets).where(eq(tickets.id, id));
  return row ?? null;
}
