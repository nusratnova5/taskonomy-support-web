/** Team access. Callers must have checked that the actor is an agent. */
import { asc, eq } from "drizzle-orm";
import type { Priority, Status } from "@/lib/tickets/rules";
import type { Database } from "./client";
import { addMessage, addReply, loadMessages } from "./conversation";
import { agents, auditLog, savedReplies, tickets } from "./schema";

type Agent = { email: string; name: string | null };
export async function getTicket(db: Database, id: number) {
  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id));
  return ticket ? { ...ticket, messages: await loadMessages(db, ticket.id, true) } : null;
}

export async function agentReply(db: Database, agent: Agent, id: number, body: string, files: string[], uploader = "00000000-0000-0000-0000-000000000000") {
  return db.transaction(async (tx) => {
    const [ticket] = await tx.select().from(tickets).where(eq(tickets.id, id)).for("update");
    if (!ticket) return null;
    const updated = await addReply(tx, ticket, "agent", agent.name ?? "Taskonomy team", body, { ids: files, uploader });
    if (updated) await tx.insert(auditLog).values({ actor: agent.email, action: "ticket: reply", target: String(id) });
    return updated;
  });
}

/** A note does not change the status or the customer's view. */
export async function addNote(db: Database, agent: Agent, id: number, body: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [ticket] = await tx.select({ id: tickets.id }).from(tickets).where(eq(tickets.id, id));
    if (!ticket) return false;
    await addMessage(tx, { ticketId: id, authorKind: "agent", authorName: agent.name ?? agent.email, body, internal: true }, null);
    await tx.insert(auditLog).values({ actor: agent.email, action: "ticket: note", target: String(id) });
    return true;
  });
}

type Fields = { status: Status; priority: Priority; assignee: string | null; topicId: number | null };

/** `becameSolved` tells the caller to email the customer. */
export async function updateTicket(
  db: Database,
  actor: string,
  id: number,
  change: Partial<Fields>,
  /** What the agent's page showed. A difference means someone else changed the ticket. */
  seen?: Partial<Fields>,
) {
  return db.transaction(async (tx) => {
    const [before] = await tx.select().from(tickets).where(eq(tickets.id, id)).for("update");
    if (!before) return null;
    const keys = Object.keys(seen ?? {}) as (keyof Fields)[];
    if (keys.some((key) => before[key] !== seen![key])) return { stale: true as const };
    const changed = (Object.keys(change) as (keyof Fields)[]).filter((key) => change[key] !== before[key]);
    if (!changed.length) return { ticket: before, becameSolved: false, changed: false };
    const status = change.status ?? before.status;
    const becameSolved = status === "solved" && before.status !== "solved";
    const [after] = await tx
      .update(tickets)
      .set({
        ...change,
        // Reopening clears the date, closing keeps it, and solving again starts the seven days afresh.
        solvedAt:
          status === "closed" ? before.solvedAt : status !== "solved" ? null : before.status === "solved" ? before.solvedAt : new Date(),
        // Only a status change moves the ticket in the queue.
        updatedAt: status === before.status ? before.updatedAt : new Date(),
      })
      .where(eq(tickets.id, id))
      .returning();
    await tx.insert(auditLog).values(changed.map((key) => ({ actor, action: `ticket: ${key} ${change[key] ?? "none"}`, target: String(id) })));
    return { ticket: after, becameSolved, changed: true };
  });
}

export const listAgents = (db: Database) => db.select({ email: agents.email }).from(agents).orderBy(asc(agents.email));

export const listSavedReplies = (db: Database) => db.select().from(savedReplies).orderBy(asc(savedReplies.title));

export async function saveReply(db: Database, actor: string, title: string, body: string) {
  await db.insert(savedReplies).values({ title, body }).onConflictDoUpdate({ target: savedReplies.title, set: { body } });
  await db.insert(auditLog).values({ actor, action: "save reply template", target: title });
}

export async function deleteReply(db: Database, actor: string, id: number) {
  const [row] = await db.delete(savedReplies).where(eq(savedReplies.id, id)).returning({ title: savedReplies.title });
  if (row) await db.insert(auditLog).values({ actor, action: "delete reply template", target: row.title });
}
