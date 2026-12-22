/** Which tickets a team member may open. Everything that reads or changes a ticket goes through here. */
import { eq, type SQL } from "drizzle-orm";
import { normalizeEmail } from "./email";
import { tickets } from "./schema";

export type Scope = "all" | "assigned";

/** Who is acting. Admins are always "all", whatever their row says. */
export type Reach = { email: string; scope: Scope };

export const reach = (agent: { email: string; role: "agent" | "admin"; scope: Scope }): Reach => ({
  email: normalizeEmail(agent.email),
  scope: agent.role === "admin" ? "all" : agent.scope,
});

/** A condition for the `where` of any ticket query; undefined when nothing is hidden. */
export const visible = (who: Reach): SQL | undefined => (who.scope === "all" ? undefined : eq(tickets.assignee, who.email));
