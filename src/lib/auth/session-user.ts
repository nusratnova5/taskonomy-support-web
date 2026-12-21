import type { User } from "@supabase/supabase-js";

export type SessionUser = { id: string; email: string; name: string | null };

export async function toSessionUser(load: () => Promise<User | null>): Promise<SessionUser | null> {
  try {
    const user = await load();
    if (!user?.email) return null;
    const name: unknown = user.user_metadata?.full_name;
    return { id: user.id, email: user.email, name: typeof name === "string" ? name : null };
  } catch (error) {
    console.error("Could not read the signed-in user", error);
    return null;
  }
}
