"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createServerSupabase();
  // "local" ends this site's session only, not the customer's session in the app.
  await supabase?.auth.signOut({ scope: "local" });
  redirect("/");
}
