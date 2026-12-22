/** What each email says. Messages are never quoted: the link shows them. */
import type { Mail } from "./send";

type TicketInfo = { id: number; subject: string; requesterEmail: string; requesterId: string | null; assignee: string | null };
export type Event = "received" | "replied" | "solved";

const site = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

const LINES: Record<Event, (id: number) => string> = {
  received: (id) => `We received your request #${id}`,
  replied: (id) => `New reply on your request #${id}`,
  solved: (id) => `Your request #${id} is solved`,
};

/** Visitors' emails carry no words the visitor typed, so the form cannot be used to send text. */
export function customerMail(event: Event, ticket: TicketInfo, guestToken?: string): Mail {
  const line = LINES[event](ticket.id);
  const link = ticket.requesterId ? `${site()}/tickets/${ticket.id}` : `${site()}/request/${guestToken}`;
  const about = ticket.requesterId ? `\n\n"${ticket.subject}"` : "";
  return {
    to: ticket.requesterEmail,
    subject: line,
    text: `${line}.${about}\n\nOpen it here:\n${link}\n\nTaskonomy Support`,
  };
}

/** To the assigned agent, or to everyone while nobody has it. */
export function teamMails(event: "new" | "reply", ticket: TicketInfo, agents: string[]): Mail[] {
  const line = event === "new" ? `New ticket #${ticket.id}` : `Customer replied on #${ticket.id}`;
  const to = ticket.assignee ? [ticket.assignee] : agents;
  return to.map((address) => ({
    to: address,
    subject: `${line}: ${ticket.subject}`,
    text: `${line} from ${ticket.requesterEmail}.\n\n${site()}/team/inbox/${ticket.id}`,
  }));
}

/** To the team when a chat needs a person. Nothing the customer typed goes in the mail. */
export function chatTeamMails(chat: { id: number; name: string | null }, agents: string[]): Mail[] {
  return agents.map((address) => ({
    to: address,
    subject: "Chat needs the team",
    text: `A customer chat needs the team.\n\n${site()}/team/chats/${chat.id}`,
  }));
}
