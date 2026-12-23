import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getAgent, getAgentRole, type AgentRole } from "@/db/agents";
import type { TeamPage } from "@/lib/team/pages";
import type { Scope } from "@/db/scope";
import { getDb } from "@/db/client";
import { getAuth } from "./server";

export type SessionUser = { id: string; email: string; name: string | null };

/** Looked up in the database, so a revoked or forged cookie does not count. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const request = await headers();
  try {
    // Renewing is left to proxy.ts, which can also send the new cookie.
    const session = await getAuth().api.getSession({ headers: request, query: { disableRefresh: true } });
    // Team roles go by address, so an unproven address is nobody.
    if (!session?.user.emailVerified) return null;
    // A block takes effect at once, even for a session that was already open.
    if (session.user.blockedAt) return null;
    return { id: session.user.id, email: session.user.email, name: session.user.name || null };
  } catch (error) {
    console.error("Could not read the signed-in user", error);
    return null;
  }
});

/** The signed-in person's team role, or null for a customer, a visitor or a failed lookup. */
export const getSessionRole = cache(async (): Promise<AgentRole | null> => {
  const user = await getSessionUser();
  return user ? getAgentRole(getDb(), user.email).catch(() => null) : null;
});

export async function requireUser(next: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (user) return user;
  redirect(`/login?next=${encodeURIComponent(next)}`);
}

/** `scope` is what this person may reach: admins always get "all". Pass the result to the ticket reads and changes. */
export async function requireAgent(): Promise<SessionUser & { role: AgentRole; scope: Scope; pages: TeamPage[] }> {
  // Set by proxy.ts.
  const user = await requireUser((await headers()).get("x-path") ?? "/team/inbox");
  const agent = await getAgent(getDb(), user.email);
  if (!agent) notFound();
  return { ...user, role: agent.role, scope: agent.scope, pages: agent.pages };
}

/** For what only an admin may see or change. Anyone else gets a 404. */
export async function requireAdmin() {
  const agent = await requireAgent();
  if (agent.role !== "admin") notFound();
  return agent;
}

/** For a team page other than the inbox: an admin always passes, an agent only if an admin opened that page to them. Anyone else gets a 404. */
export async function requirePage(page: TeamPage) {
  const agent = await requireAgent();
  if (!agent.pages.includes(page)) notFound();
  return agent;
}
