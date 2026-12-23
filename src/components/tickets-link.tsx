import { NavLink } from "@/components/nav-link";
import { getSessionRole, getSessionUser } from "@/lib/auth/session";

/** The last link of the main menu: a person's own tickets, or for a visitor the way to reach us. An admin works in the team area. */
export async function TicketsLink() {
  if (!(await getSessionUser())) return <NavLink href="/contact">Contact us</NavLink>;
  if ((await getSessionRole()) === "admin") return null;
  return <NavLink href="/tickets">My tickets</NavLink>;
}
