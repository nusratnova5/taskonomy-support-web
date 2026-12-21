import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getAgentRole, type AgentRole } from "@/db/agents";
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
    return { id: session.user.id, email: session.user.email, name: session.user.name || null };
  } catch (error) {
    console.error("Could not read the signed-in user", error);
    return null;
  }
});

export async function requireUser(next: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (user) return user;
  redirect(`/login?next=${encodeURIComponent(next)}`);
}

export async function requireAgent(): Promise<SessionUser & { role: AgentRole }> {
  const user = await requireUser("/admin");
  const role = await getAgentRole(getDb(), user.email);
  if (!role) notFound();
  return { ...user, role };
}
