/** Team access. Callers must have checked that the actor is an agent. */
import { and, asc, eq } from "drizzle-orm";
import type { Priority, Status } from "@/lib/tickets/rules";
import type { Database } from "./client";
import { addMessage, addReply, loadMessages, type Saved } from "./conversation";
import { agents, auditLog, savedReplies, tickets, users } from "./schema";
import { visible, type Reach } from "./scope";

type Agent = Reach & { name: string | null };

/** Owns no files, so nothing can be attached without saying who is writing. */
const NOBODY = "00000000-0000-0000-0000-000000000000";

/** Null when there is no such ticket or this person may not open it: the two look the same. */
export async function getTicket(db: Database, id: number, who: Reach) {
  const [ticket] = await db.select().from(tickets).where(and(eq(tickets.id, id), visible(who)));
  return ticket ? { ...ticket, messages: await loadMessages(db, ticket.id) } : null;
}

/** Whether the inbox would open this ticket for them. */
export async function canOpen(db: Database, id: number, who: Reach): Promise<boolean> {
  return (await db.$count(tickets, and(eq(tickets.id, id), visible(who)))) > 0;
}

/** Removes the ticket with its messages, files, tags and read marks. It cannot be taken back. */
export async function deleteTicket(db: Database, actor: string, id: number): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [row] = await tx.delete(tickets).where(eq(tickets.id, id)).returning({ id: tickets.id, subject: tickets.subject });
    if (row) await tx.insert(auditLog).values({ actor, action: `delete ticket: ${row.subject.slice(0, 80)}`, target: String(id) });
    return Boolean(row);
  });
}

export async function agentReply(db: Database, agent: Agent, id: number, body: string, files: string[], author: string | null = null, parentId: number | null = null): Promise<Saved | null> {
  return db.transaction(async (tx) => {
    const [ticket] = await tx.select().from(tickets).where(and(eq(tickets.id, id), visible(agent))).for("update");
    if (!ticket) return null;
    const updated = await addReply(tx, ticket, { kind: "agent", id: author, name: agent.name ?? "Taskonomy team" }, body, { ids: files, uploader: author ?? NOBODY }, parentId);
    if (updated) await tx.insert(auditLog).values({ actor: agent.email, action: "ticket: reply", target: String(id) });
    return updated;
  });
}

/** A note does not change the status or the customer's view. */
export async function addNote(db: Database, agent: Agent, id: number, body: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [ticket] = await tx.select({ id: tickets.id }).from(tickets).where(and(eq(tickets.id, id), visible(agent)));
    if (!ticket) return false;
    await addMessage(tx, { ticketId: id, authorKind: "agent", authorName: agent.name ?? agent.email, body, internal: true }, null);
    await tx.insert(auditLog).values({ actor: agent.email, action: "ticket: note", target: String(id) });
    return true;
  });
}

type Fields = { status: Status; priority: Priority; assignee: string | null; topicId: number | null };

const NO_NEWS = { becameSolved: false, assigneeChanged: false, reopened: false, becameClosed: false, previousAssignee: null as string | null };

/** What the caller should email: the customer about `becameSolved`, `reopened` and `becameClosed`, the new assignee about `assigneeChanged`, the one who had it about `previousAssignee`. */
export async function updateTicket(
  db: Database,
  actor: Reach,
  id: number,
  change: Partial<Fields>,
  /** What the agent's page showed. A difference means someone else changed the ticket. */
  seen?: Partial<Fields>,
) {
  return db.transaction(async (tx) => {
    const [before] = await tx.select().from(tickets).where(and(eq(tickets.id, id), visible(actor))).for("update");
    if (!before) return null;
    const keys = Object.keys(seen ?? {}) as (keyof Fields)[];
    if (keys.some((key) => before[key] !== seen![key])) return { stale: true as const };
    const changed = (Object.keys(change) as (keyof Fields)[]).filter((key) => change[key] !== before[key]);
    if (!changed.length) return { ticket: before, ...NO_NEWS, changed: false };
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
    await tx.insert(auditLog).values(changed.map((key) => ({ actor: actor.email, action: `ticket: ${key} ${change[key] ?? "none"}`, target: String(id) })));
    const assigneeChanged = changed.includes("assignee");
    return {
      ticket: after,
      becameSolved,
      assigneeChanged,
      // Back in the queue after being solved or closed.
      reopened: (before.status === "solved" || before.status === "closed") && (status === "open" || status === "waiting"),
      becameClosed: status === "closed" && before.status !== "closed",
      previousAssignee: assigneeChanged ? before.assignee : null,
      changed: true,
    };
  });
}

/** Everyone on the team who has a confirmed account, so a ticket is never given to someone who cannot open it. By the name on their account; without one, the start of the address stands in. Two people with one name also show their address. */
export async function listAgents(db: Database): Promise<{ email: string; name: string }[]> {
  const rows = await db.select({ email: agents.email, name: users.name }).from(agents).innerJoin(users, and(eq(users.email, agents.email), eq(users.emailVerified, true))).orderBy(asc(agents.email));
  const named = rows.map(({ email, name }) => ({ email, name: name?.trim() || email.split("@")[0] }));
  return named.map((row) => (named.some((other) => other !== row && other.name === row.name) ? { ...row, name: `${row.name} (${row.email})` } : row));
}

export const listSavedReplies = (db: Database) => db.select().from(savedReplies).orderBy(asc(savedReplies.title));

export async function saveReply(db: Database, actor: string, title: string, body: string) {
  await db.insert(savedReplies).values({ title, body }).onConflictDoUpdate({ target: savedReplies.title, set: { body } });
  await db.insert(auditLog).values({ actor, action: "save reply template", target: title });
}

export async function deleteReply(db: Database, actor: string, id: number) {
  const [row] = await db.delete(savedReplies).where(eq(savedReplies.id, id)).returning({ title: savedReplies.title });
  if (row) await db.insert(auditLog).values({ actor, action: "delete reply template", target: row.title });
}
