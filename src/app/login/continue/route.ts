import { redirect } from "next/navigation";
import { getSessionRole, getSessionUser } from "@/lib/auth/session";

/** The last stop after signing in with no page asked for: team members go to the inbox, everyone else to their tickets. */
export async function GET() {
  if (!(await getSessionUser())) redirect("/login");
  redirect((await getSessionRole()) ? "/team/inbox" : "/tickets");
}
