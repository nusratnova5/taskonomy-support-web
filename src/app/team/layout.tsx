import { Suspense, type ReactNode } from "react";
import { ChatAlerts } from "@/components/chat/alerts";
import { Rail } from "@/components/inbox/rail";
import { Topbar } from "@/components/inbox/topbar";
import { countWaiting } from "@/db/agent-chats";
import { getAgent } from "@/db/agents";
import { getDb } from "@/db/client";
import { getSessionUser } from "@/lib/auth/session";

/** Only hides the link: the team page checks for itself. */
async function AdminRail() {
  const user = await getSessionUser();
  const agent = user && (await getAgent(getDb(), user.email));
  const chats = agent ? await countWaiting(getDb(), agent) : 0;
  return <Rail admin={agent?.role === "admin"} pages={agent?.pages} chats={chats} />;
}

export default function TeamLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <Topbar />
      <div className="flex flex-1 flex-col md:flex-row">
        {/* The same bar stands in while the role is read, so nothing moves. */}
        <Suspense fallback={<Rail admin={false} />}>
          <AdminRail />
        </Suspense>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
        <ChatAlerts />
      </div>
    </div>
  );
}
