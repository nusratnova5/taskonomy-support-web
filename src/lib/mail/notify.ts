import { after } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, type Database } from "@/db/client";
import type { Saved } from "@/db/conversation";
import { replyRecipient } from "@/db/forum-changes";
import { ticketMessages, users } from "@/db/schema";
import { listTeam } from "@/db/team";
import { issueGuestLink } from "@/db/tickets";
import type { Author } from "@/lib/forum/public";
import { commentMail, customerMail, teamMails, type Event, type TeamEvent } from "./notices";
import { sendMail, type Mail } from "./send";

type Ticket = Parameters<typeof customerMail>[1];

async function toCustomer(db: Database, event: Event, ticket: Ticket, replyId?: number): Promise<Mail> {
  const token = ticket.requesterId ? undefined : await issueGuestLink(db, ticket.id);
  return customerMail(event, ticket, token, replyId);
}

async function toTeam(db: Database, event: TeamEvent, ticket: Ticket): Promise<Mail[]> {
  // An unassigned ticket goes to everyone who can open it, which leaves out agents limited to their own.
  const agents = (await listTeam(db)).filter((a) => a.role === "admin" || a.scope === "all").map((a) => a.email);
  return teamMails(event, ticket, agents);
}

/** Everyone who hears about a reply: one email each, and never the person who wrote it. */
export async function replyMails(db: Database, saved: Saved, by: Author): Promise<Mail[]> {
  const [asker, team, answered, [author]] = await Promise.all([
    by === "customer" ? null : toCustomer(db, "replied", saved, saved.messageId),
    by === "agent" ? [] : toTeam(db, by === "member" ? "community" : "reply", saved),
    replyRecipient(db, saved.messageId),
    db.select({ email: users.email }).from(ticketMessages).innerJoin(users, eq(ticketMessages.authorId, users.id)).where(eq(ticketMessages.id, saved.messageId)),
  ]);
  const mails = [...(asker ? [asker] : []), ...team, ...(answered ? [commentMail(answered, saved, saved.messageId)] : [])];
  // Someone on the team can also be the person who asked.
  const written = new Set(author ? [author.email.toLowerCase()] : []);
  return mails.filter(({ to }) => !written.has(to.toLowerCase()) && written.add(to.toLowerCase()));
}

/** Sent after the response, so the person does not wait for the mail server. */
function later(what: string, mails: () => Promise<Mail[]>) {
  after(async () => {
    try {
      await Promise.all((await mails()).map(sendMail));
    } catch (error) {
      console.error(`Could not send emails: ${what}`, error);
    }
  });
}

export const tellCustomer = (event: Event, ticket: Ticket) => later(event, async () => [await toCustomer(getDb(), event, ticket)]);
export const tellTeam = (event: TeamEvent, ticket: Ticket) => later(event, () => toTeam(getDb(), event, ticket));
export const tellReply = (saved: Saved, by: Author) => later("reply", () => replyMails(getDb(), saved, by));
