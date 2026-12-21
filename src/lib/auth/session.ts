import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db/client";
import { upsertUser } from "@/db/users";
import { createServerSupabase } from "@/lib/supabase/server";
import { toSessionUser, type SessionUser } from "./session-user";

export type { SessionUser };

/** getUser() asks Supabase, so a forged or stale cookie does not count. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  const user = await toSessionUser(async () => (await supabase.auth.getUser()).data.user);
  if (user) {
    try {
      await upsertUser(getDb(), user);
    } catch (error) {
      console.error("Could not save the user", error);
    }
  }
  return user;
});

export async function requireUser(next: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
