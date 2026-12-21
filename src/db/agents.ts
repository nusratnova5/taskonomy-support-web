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
