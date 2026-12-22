import "server-only";
import { getAgent } from "@/db/agents";
import { getDb } from "@/db/client";
import type { Reach } from "@/db/scope";
import { getSessionUser } from "@/lib/auth/session";

/** The signed-in team member, or null for anyone else. For route handlers, which cannot redirect to a login page. */
export async function currentAgent(): Promise<(Reach & { name: string | null }) | null> {
  const user = await getSessionUser();
  const agent = user && (await getAgent(getDb(), user.email));
  return agent && user ? { email: agent.email, scope: agent.scope, name: user.name } : null;
}
