import { after } from "next/server";
import { listAgents } from "@/db/agent-tickets";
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
      const agents = (await listAgents(getDb())).map((a) => a.email);
      await Promise.all(teamMails(event, ticket, agents).map(sendMail));
    } catch (error) {
      console.error("Could not tell the team", error);
    }
  });
}
