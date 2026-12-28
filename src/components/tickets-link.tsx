import { ContactUs } from "@/components/contact-us";
import { NavLink } from "@/components/nav-link";
import { getSessionRole, getSessionUser } from "@/lib/auth/session";

/** An agent's own tickets, beside the way back to the team area. A customer finds theirs in the account menu; an admin works in the team area. */
export async function TicketsLink() {
  if (!(await getSessionUser())) return null;
  if ((await getSessionRole()) !== "agent") return null;
  return <NavLink href="/tickets">My tickets</NavLink>;
}

/** "Contact us" in the header, for everyone but the team, who give the help. */
export async function HelpLink({ inline = false }: { inline?: boolean }) {
  return (await getSessionRole()) ? null : <ContactUs full={inline} />;
}
