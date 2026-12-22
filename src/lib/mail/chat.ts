import type { Database } from "@/db/client";
import { listTeam } from "@/db/team";
import { chatTeamMails } from "./notices";
import { sendMail } from "./send";

/** Admins and agents who can open unassigned work, as `tellTeam` does. Already runs after the response. */
export async function tellTeamAboutChat(db: Database, chat: { id: number; name: string | null }) {
  const agents = (await listTeam(db)).filter((agent) => agent.role === "admin" || agent.scope === "all").map((agent) => agent.email);
  await Promise.all(chatTeamMails(chat, agents).map(sendMail));
}
