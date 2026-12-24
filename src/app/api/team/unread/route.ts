import { getAgent } from "@/db/agents";
import { getDb } from "@/db/client";
import { inboxPulse } from "@/db/unread";
import { getSessionUser } from "@/lib/auth/session";

const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Asked every half minute by the team menu. proxy.ts skips it, so an unattended tab does not keep a session alive. */
export async function GET() {
  const user = await getSessionUser();
  try {
    const agent = user && (await getAgent(getDb(), user.email));
    return agent ? reply(await inboxPulse(getDb(), agent)) : reply({ error: "Not on the team." }, 401);
  } catch (error) {
    console.error("Could not count unread tickets", error);
    return reply({ error: "Could not count unread tickets." }, 500);
  }
}
