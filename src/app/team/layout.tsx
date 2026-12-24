import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Rail } from "@/components/inbox/rail";
import { Topbar } from "@/components/inbox/topbar";
import { getAgent } from "@/db/agents";
import { getDb } from "@/db/client";
import { inboxPulse } from "@/db/unread";
import { getSessionUser } from "@/lib/auth/session";
import { menuGroups } from "@/lib/team/pages";

/** Only hides links: every page checks for itself. */
async function AdminRail() {
  const user = await getSessionUser();
  const agent = user && (await getAgent(getDb(), user.email));
  // From here it reaches the public "Page not found", so a customer never sees the team area's own.
  if (user && !agent) notFound();
  return agent ? <Rail groups={menuGroups(agent.role === "admin", agent.pages)} unread={await inboxPulse(getDb(), agent)} /> : <Rail groups={[]} />;
}

export default function TeamLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <Topbar />
      <div className="flex flex-1 flex-col md:flex-row">
        {/* An empty bar of the same size stands in while the role is read, so nothing moves. */}
        <Suspense fallback={<Rail groups={[]} />}>
          <AdminRail />
        </Suspense>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
