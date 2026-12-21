import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getAgentRole, type AgentRole } from "@/db/agents";
import { getDb } from "@/db/client";
import { upsertUser } from "@/db/users";
import { AUTH_DEADLINE_MS, withDeadline } from "@/lib/deadline";
import { createServerSupabase } from "@/lib/supabase/server";
import { assuranceLevel, needsSecondStep } from "./assurance";
import { toSessionUser, type SessionUser } from "./session-user";

export type { SessionUser };

type Session = { user: SessionUser | null; secondStepPending: boolean };

const SIGNED_OUT: Session = { user: null, secondStepPending: false };

/** getUser() asks Supabase, so a forged or stale cookie does not count. */
export const readSession = cache(async (): Promise<Session> => {
  const supabase = await createServerSupabase();
  if (!supabase) return SIGNED_OUT;

  let pending = false;
  const load = async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return null;
    const claims = (await supabase.auth.getClaims()).data?.claims;
    pending = needsSecondStep(assuranceLevel(data.user.factors, claims?.aal));
    return data.user;
  };
  const user = await toSessionUser(() => withDeadline(load(), AUTH_DEADLINE_MS));
  if (!user) return SIGNED_OUT;
  if (pending) return { user: null, secondStepPending: true };

  try {
    await upsertUser(getDb(), user);
  } catch (error) {
    console.error("Could not save the user", error);
  }
  return { user, secondStepPending: false };
});

export async function getSessionUser(): Promise<SessionUser | null> {
  return (await readSession()).user;
}

export async function requireUser(next: string): Promise<SessionUser> {
  const { user, secondStepPending } = await readSession();
  if (user) return user;
  const page = secondStepPending ? "/login/verify" : "/login";
  redirect(`${page}?next=${encodeURIComponent(next)}`);
}

export async function requireAgent(): Promise<SessionUser & { role: AgentRole }> {
  const user = await requireUser("/admin");
  const role = await getAgentRole(getDb(), user.email);
  if (!role) notFound();
  return { ...user, role };
}
