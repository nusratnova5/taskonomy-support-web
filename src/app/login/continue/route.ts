import { redirect } from "next/navigation";
import { getAgentRole } from "@/db/agents";
import { getDb } from "@/db/client";
import { getSessionUser } from "@/lib/auth/session";

/** The last stop after signing in with no page asked for: team members go to the inbox, everyone else to their tickets. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const role = await getAgentRole(getDb(), user.email).catch(() => null);
  redirect(role ? "/team/inbox" : "/tickets");
}
