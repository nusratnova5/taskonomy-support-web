import { eq } from "drizzle-orm";
import type { Database } from "./client";
import { normalizeEmail } from "./email";
import { agents } from "./schema";

export type AgentRole = "agent" | "admin";

export async function addAgent(db: Database, email: string, role: AgentRole): Promise<void> {
  await db
    .insert(agents)
    .values({ email: normalizeEmail(email), role })
    .onConflictDoUpdate({ target: agents.email, set: { role } });
}

export async function getAgentRole(db: Database, email: string): Promise<AgentRole | null> {
  const [row] = await db
    .select({ role: agents.role })
    .from(agents)
    .where(eq(agents.email, normalizeEmail(email)));
  return row?.role ?? null;
}

/** True if there was someone to remove. */
export async function removeAgent(db: Database, email: string): Promise<boolean> {
  const removed = await db
    .delete(agents)
    .where(eq(agents.email, normalizeEmail(email)))
    .returning({ email: agents.email });
  return removed.length > 0;
}
