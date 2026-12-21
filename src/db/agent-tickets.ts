/** Team access. Callers must have checked that the actor is an agent. */
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { Priority, Status } from "@/lib/tickets/rules";
import type { Database } from "./client";
import { addMessage, addReply, loadMessages } from "./conversation";
import { agents, auditLog, savedReplies, tickets, topics } from "./schema";

type Agent = { email: string; name: string | null };
export type QueueFilter = { status?: Status; priority?: Priority; topicId?: number; plan?: string; assignee?: string };

export const QUEUE_SIZE = 200;

/** Urgent first, then whoever has waited longest. */
export async function queue(db: Database, filter: QueueFilter) {
  return db
    .select({
      id: tickets.id,
      subject: tickets.subject,
      status: tickets.status,
      priority: tickets.priority,
      plan: tickets.workspacePlan,
      assignee: tickets.assignee,
      email: tickets.requesterEmail,
      topic: topics.title,
      updatedAt: tickets.updatedAt,
    })
    .from(tickets)
    .leftJoin(topics, eq(tickets.topicId, topics.id))
    .where(
      and(
        filter.status && eq(tickets.status, filter.status),
        filter.priority && eq(tickets.priority, filter.priority),
        filter.topicId ? eq(tickets.topicId, filter.topicId) : undefined,
        filter.plan ? eq(tickets.workspacePlan, filter.plan) : undefined,
        filter.assignee === "none" ? isNull(tickets.assignee) : filter.assignee ? eq(tickets.assignee, filter.assignee) : undefined,
      ),
    )
    .orderBy(sql`case ${tickets.priority} when 'urgent' then 0 when 'normal' then 1 else 2 end`, asc(tickets.updatedAt))
    // One more than shown, so the page can say the list is cut off.
    .limit(QUEUE_SIZE + 1);
}

export async function getTicket(db: Database, id: number) {
  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id));
  return ticket ? { ...ticket, messages: await loadMessages(db, ticket.id, true) } : null;
}

export async function agentReply(db: Database, agent: Agent, id: number, body: string, files: string[], uploader = "00000000-0000-0000-0000-000000000000") {
  return db.transaction(async (tx) => {
    const [ticket] = await tx.select().from(tickets).where(eq(tickets.id, id)).for("update");
    if (!ticket) return null;
    const updated = await addReply(tx, ticket, "agent", agent.name ?? "Taskonomy team", body, { ids: files, uploader });
    if (updated) await tx.insert(auditLog).values({ actor: agent.email, action: "reply to ticket", target: String(id) });
    return updated;
  });
}

/** A note does not change the status or the customer's view. */
export async function addNote(db: Database, agent: Agent, id: number, body: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [ticket] = await tx.select({ id: tickets.id }).from(tickets).where(eq(tickets.id, id));
    if (!ticket) return false;
    await addMessage(tx, { ticketId: id, authorKind: "agent", authorName: agent.name ?? agent.email, body, internal: true }, null);
    await tx.insert(auditLog).values({ actor: agent.email, action: "note on ticket", target: String(id) });
    return true;
  });
}

type Fields = { status: Status; priority: Priority; assignee: string | null };

/** `becameSolved` tells the caller to email the customer. */
export async function updateTicket(
  db: Database,
  actor: string,
  id: number,
  change: Fields,
  /** What the agent's page showed. A difference means someone else changed the ticket. */
  seen?: Fields,
) {
  return db.transaction(async (tx) => {
    const [before] = await tx.select().from(tickets).where(eq(tickets.id, id)).for("update");
    if (!before) return null;
    if (seen && (before.status !== seen.status || before.priority !== seen.priority || before.assignee !== seen.assignee)) {
      return { stale: true as const };
    }
    const becameSolved = change.status === "solved" && before.status !== "solved";
    const [after] = await tx
      .update(tickets)
      .set({
        ...change,
        // Reopening clears the date, closing keeps it, and solving again starts the seven days afresh.
        solvedAt:
          change.status === "closed"
            ? before.solvedAt
            : change.status !== "solved"
              ? null
              : before.status === "solved"
                ? before.solvedAt
                : new Date(),
        // Only a status change moves the ticket in the queue.
        updatedAt: change.status === before.status ? before.updatedAt : new Date(),
      })
      .where(eq(tickets.id, id))
      .returning();
    await tx.insert(auditLog).values({ actor, action: `set ${change.status}, ${change.priority}`, target: String(id) });
    return { ticket: after, becameSolved };
  });
}

export const listAgents = (db: Database) => db.select({ email: agents.email }).from(agents).orderBy(asc(agents.email));

export const listPlans = async (db: Database) =>
  (await db.selectDistinct({ plan: tickets.workspacePlan }).from(tickets)).flatMap((r) => (r.plan ? [r.plan] : []));

export const listSavedReplies = (db: Database) => db.select().from(savedReplies).orderBy(asc(savedReplies.title));

export async function saveReply(db: Database, actor: string, title: string, body: string) {
  await db.insert(savedReplies).values({ title, body }).onConflictDoUpdate({ target: savedReplies.title, set: { body } });
  await db.insert(auditLog).values({ actor, action: "save reply template", target: title });
}

export async function deleteReply(db: Database, actor: string, id: number) {
  const [row] = await db.delete(savedReplies).where(eq(savedReplies.id, id)).returning({ title: savedReplies.title });
  if (row) await db.insert(auditLog).values({ actor, action: "delete reply template", target: row.title });
}
