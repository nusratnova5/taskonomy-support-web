import { eq } from "drizzle-orm";
import { PAGE_KEYS, cleanPages, type TeamPage } from "@/lib/team/pages";
import type { Database } from "./client";
import { normalizeEmail } from "./email";
import { agents } from "./schema";
import { reach, type Reach } from "./scope";

export type AgentRole = "agent" | "admin";

export async function getAgentRole(db: Database, email: string): Promise<AgentRole | null> {
  const [row] = await db
    .select({ role: agents.role })
    .from(agents)
    .where(eq(agents.email, normalizeEmail(email)));
  return row?.role ?? null;
}

/** Role and what the person may reach, or null for someone who is not on the team. */
export async function getAgent(db: Database, email: string): Promise<(Reach & { role: AgentRole; pages: TeamPage[] }) | null> {
  const [row] = await db
    .select({ role: agents.role, scope: agents.scope, pages: agents.pages })
    .from(agents)
    .where(eq(agents.email, normalizeEmail(email)));
  // Admins can open every page, whatever their row says.
  return row ? { ...reach({ email, ...row }), role: row.role, pages: row.role === "admin" ? [...PAGE_KEYS] : cleanPages(row.pages) } : null;
}
