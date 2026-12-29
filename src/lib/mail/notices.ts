/** What each email says. Only the team's replies to a customer, and a customer's own to the team, are quoted; everything else leaves the words to the link. */
import { publicName, type Author } from "@/lib/forum/public";
import { ticketHref } from "@/lib/forum/query";
import { siteUrl } from "@/lib/site";
import type { Visibility } from "@/lib/tickets/rules";
import type { Inline, MessageFiles } from "./images";
import { plainText } from "./plain";
import { renderHtml, type Layout } from "./layout";
import type { Mail } from "./send";

/** The plain text for old mail apps, and the designed version for the rest. */
const designed = (mail: Mail, layout: Layout & { quote?: Quote }): Mail => ({
  ...mail,
  html: renderHtml(layout, siteUrl()),
  ...(layout.quote?.images.length ? { images: layout.quote.images } : {}),
});

type TicketInfo = { id: number; subject: string; requesterEmail: string; requesterId: string | null; assignee: string | null; visibility: Visibility };
export type Event = "received" | "replied" | "solved" | "reopened" | "closed";

const LINES: Record<Event, (id: number) => string> = {
  received: (id) => `We received your request #${id}`,
  replied: (id) => `New reply on your request #${id}`,
  solved: (id) => `Your request #${id} is solved`,
  reopened: (id) => `Your request #${id} was reopened`,
  closed: (id) => `Your request #${id} was closed`,
};

/** Email only tells people something happened; the conversation lives on the website. */
const NOTIFICATION_ONLY = "To reply, use the button or link above. Replies sent to this email are not added to your ticket.";
const NO_REPLIES = "Replies sent to this email are not added to your ticket.";

const CUSTOMER_TEXT: Record<Event, string> = {
  received: "Thanks for getting in touch. Our team will look at your request and reply as soon as they can.",
  replied: "Our team has replied. Open your request to read the whole conversation and reply.",
  solved: "We marked your request as solved. If it is not, open it and reply, and we will pick it up again.",
  reopened: "Our team reopened your request, so it is being looked at again. Open it to see where it stands and to reply.",
  closed: "We closed your request, so it can no longer be replied to. If you still need help, please send us a new question.",
};

export type Quote = { from: string; text: string; images: Inline[]; files: string[] };
const QUOTE_MAX = 1500;
/** The words of a reply, cut to a length an email can carry, with the rest left to the link. */
export const quoted = (name: string, body: string, kind: Author, attached: MessageFiles = { images: [], others: [] }): Quote => {
  const text = plainText(body);
  // A first name, as in "Reply from Dee". A saved name can be an email address, or one that is not a person's, so those become the team or "the customer".
  const person = publicName(name, kind);
  const first = person.startsWith("Taskonomy") ? null : person.split(" ")[0];
  const who = first ?? (kind === "agent" ? "the Taskonomy team" : "the customer");
  return { from: `Reply from ${who}`, images: attached.images, files: attached.others, text: text.length > QUOTE_MAX ? `${text.slice(0, QUOTE_MAX).trimEnd()}…\n\n(Continued on the website.)` : text };
};
const quoteText = (q?: Quote) => {
  if (!q) return "";
  const pictures = q.images.map((i) => `\n[Image: ${i.name}]`).join("");
  const files = q.files.length ? `\nAlso attached: ${q.files.join(", ")} (open the ticket to download)` : "";
  return `\n\n${q.from}:\n${q.text}${pictures}${files}`;
};

/**
 * Visitors' emails carry no words the visitor typed, so the form cannot be used to send text.
 * `quote` is only ever a team member's reply, which the customer is meant to read.
 */
export function customerMail(event: Event, ticket: TicketInfo, guestToken?: string, replyId?: number, quote?: Quote): Mail {
  const line = LINES[event](ticket.id);
  // Always the /tickets address: it forwards to the forum while the ticket is public, and still works once it is private.
  // A closed ticket cannot be replied to, so it only offers to open it.
  const closed = event === "closed";
  const own = ticketHref({ id: ticket.id, visibility: "private" }, replyId);
  const at = replyId ? `?reply=${replyId}#reply-${replyId}` : "";
  const link = siteUrl() + (ticket.requesterId ? own : `/request/${guestToken}${at}`);
  const about = ticket.requesterId ? `\n\n"${ticket.subject}"` : "";
  const mail = {
    to: ticket.requesterEmail,
    subject: line,
    text: `${line}.${about}${quoteText(quote)}\n\n${closed ? "View your ticket" : "View & reply to your ticket"}:\n${link}\n\n${closed ? NO_REPLIES : NOTIFICATION_ONLY}\n\nTaskonomy Support`,
  };
  return designed(mail, {
    heading: line,
    paragraphs: [CUSTOMER_TEXT[event]],
    quote,
    details: [["Request", `#${ticket.id}`], ...(ticket.requesterId ? ([["Subject", ticket.subject]] as [string, string][]) : [])],
    action: { label: closed ? "View Ticket" : "View & Reply to Ticket", url: link },
    note: `${closed ? NO_REPLIES : NOTIFICATION_ONLY} You are getting this email because of a request made with this address.`,
  });
}

/** To another customer, when someone answers their reply on the forum. */
export function commentMail(to: string, ticket: { id: number; subject: string }, replyId: number): Mail {
  const line = `New reply to your comment on #${ticket.id}`;
  const url = siteUrl() + ticketHref({ id: ticket.id, visibility: "public" }, replyId);
  return designed(
    { to, subject: line, text: `${line}.\n\n"${ticket.subject}"\n\nOpen it here:\n${url}\n\nTaskonomy Support` },
    { heading: line, paragraphs: ["Someone answered your comment in the community."], details: [["Request", `#${ticket.id}`], ["Subject", ticket.subject]], action: { label: "Read the reply", url } },
  );
}

const TEAM_LINES = {
  new: (id: number) => `New ticket #${id}`,
  reply: (id: number) => `Customer replied on #${id}`,
  community: (id: number) => `Another customer replied on #${id}`,
  assigned: (id: number) => `Ticket #${id} was assigned to you`,
  unassigned: (id: number) => `Ticket #${id} was reassigned`,
  customerSolved: (id: number) => `Customer marked #${id} as solved`,
};
const TEAM_TEXT: Record<keyof typeof TEAM_LINES, string> = {
  new: "A customer opened a new ticket.",
  reply: "The customer wrote back on this ticket.",
  community: "A customer replied on this ticket in the community.",
  assigned: "This ticket is now yours.",
  unassigned: "This ticket is no longer yours.",
  customerSolved: "The customer says their question is answered. It closes by itself in seven days, unless they write again.",
};
export type TeamEvent = keyof typeof TEAM_LINES;

/**
 * To the assigned agent, or to everyone while nobody has it. A new ticket goes to the support admin when one is set.
 * One email per address, however it was reached.
 */
export function teamMails(event: TeamEvent, ticket: TicketInfo, agents: string[], supportAdmin?: string, quote?: Quote, previous?: string): Mail[] {
  const line = TEAM_LINES[event](ticket.id);
  // The asker did not write a community reply, so their address would mislead.
  const from = event === "community" || event === "assigned" || event === "unassigned" ? "" : ` from ${ticket.requesterEmail}`;
  // Nobody has it yet: the support admin, or everyone who can open it while none is set. A reassigned ticket tells whoever had it.
  const unowned = supportAdmin ? [supportAdmin] : agents;
  const to = event === "unassigned" ? (previous ? [previous] : []) : event === "new" ? unowned : ticket.assignee ? [ticket.assignee] : unowned;
  const seen = new Set<string>();
  const url = `${siteUrl()}/team/inbox/${ticket.id}`;
  const details: [string, string][] = [["Ticket", `#${ticket.id}`], ["Subject", ticket.subject]];
  if (event !== "community" && event !== "assigned" && event !== "unassigned") details.push(["Customer", ticket.requesterEmail]);
  if (event === "unassigned") details.push(["Now assigned to", ticket.assignee ?? "Nobody"]);
  else if (ticket.assignee) details.push(["Assigned to", ticket.assignee]);
  return to.filter((a) => !seen.has(a.toLowerCase()) && seen.add(a.toLowerCase())).map((address) =>
    designed(
      { to: address, subject: `${line}: ${ticket.subject}`, text: `${line}${from}.${quoteText(quote)}\n\n${url}` },
      { heading: line, paragraphs: [TEAM_TEXT[event]], quote, details, action: { label: "Open ticket", url } },
    ),
  );
}
