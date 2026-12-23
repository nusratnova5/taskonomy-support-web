/** What each email says. Messages are never quoted: the link shows them. */
import { ticketHref } from "@/lib/forum/query";
import type { Visibility } from "@/lib/tickets/rules";
import type { Mail } from "./send";

type TicketInfo = { id: number; subject: string; requesterEmail: string; requesterId: string | null; assignee: string | null; visibility: Visibility };
export type Event = "received" | "replied" | "solved";

const site = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

const LINES: Record<Event, (id: number) => string> = {
  received: (id) => `We received your request #${id}`,
  replied: (id) => `New reply on your request #${id}`,
  solved: (id) => `Your request #${id} is solved`,
};

/** Visitors' emails carry no words the visitor typed, so the form cannot be used to send text. */
export function customerMail(event: Event, ticket: TicketInfo, guestToken?: string, replyId?: number): Mail {
  const line = LINES[event](ticket.id);
  // Always the /tickets address: it forwards to the forum while the ticket is public, and still works once it is private.
  const own = ticketHref({ id: ticket.id, visibility: "private" }, replyId);
  const at = replyId ? `?reply=${replyId}#reply-${replyId}` : "";
  const link = site() + (ticket.requesterId ? own : `/request/${guestToken}${at}`);
  const about = ticket.requesterId ? `\n\n"${ticket.subject}"` : "";
  return {
    to: ticket.requesterEmail,
    subject: line,
    text: `${line}.${about}\n\nOpen it here:\n${link}\n\nTaskonomy Support`,
  };
}

/** To another customer, when someone answers their reply on the forum. */
export function commentMail(to: string, ticket: { id: number; subject: string }, replyId: number): Mail {
  const line = `New reply to your comment on #${ticket.id}`;
  return {
    to,
    subject: line,
    text: `${line}.\n\n"${ticket.subject}"\n\nOpen it here:\n${site()}${ticketHref({ id: ticket.id, visibility: "public" }, replyId)}\n\nTaskonomy Support`,
  };
}

const TEAM_LINES = {
  new: (id: number) => `New ticket #${id}`,
  reply: (id: number) => `Customer replied on #${id}`,
  community: (id: number) => `Another customer replied on #${id}`,
};
export type TeamEvent = keyof typeof TEAM_LINES;

/** To the assigned agent, or to everyone while nobody has it. */
export function teamMails(event: TeamEvent, ticket: TicketInfo, agents: string[]): Mail[] {
  const line = TEAM_LINES[event](ticket.id);
  // The asker did not write a community reply, so their address would mislead.
  const from = event === "community" ? "" : ` from ${ticket.requesterEmail}`;
  const to = ticket.assignee ? [ticket.assignee] : agents;
  return to.map((address) => ({
    to: address,
    subject: `${line}: ${ticket.subject}`,
    text: `${line}${from}.\n\n${site()}/team/inbox/${ticket.id}`,
  }));
}
