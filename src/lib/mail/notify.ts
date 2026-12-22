import { after } from "next/server";
import { listTeam } from "@/db/team";
import { getDb } from "@/db/client";
import { issueGuestLink } from "@/db/tickets";
import { customerMail, teamMails, type Event } from "./notices";
import { sendMail } from "./send";

type Ticket = Parameters<typeof customerMail>[1];

/** Sent after the response, so the person does not wait for the mail server. */
export function tellCustomer(event: Event, ticket: Ticket) {
  after(async () => {
    try {
      const token = ticket.requesterId ? undefined : await issueGuestLink(getDb(), ticket.id);
      await sendMail(customerMail(event, ticket, token));
    } catch (error) {
      console.error("Could not tell the customer", error);
    }
  });
}

export function tellTeam(event: "new" | "reply", ticket: Ticket) {
  after(async () => {
    try {
      // An unassigned ticket goes to everyone who can open it, which leaves out agents limited to their own.
      const agents = (await listTeam(getDb())).filter((a) => a.role === "admin" || a.scope === "all").map((a) => a.email);
      await Promise.all(teamMails(event, ticket, agents).map(sendMail));
    } catch (error) {
      console.error("Could not tell the team", error);
    }
  });
}
