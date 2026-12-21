import { Suspense, type ReactNode } from "react";
import { Rail } from "@/components/inbox/rail";
import { getAgentRole } from "@/db/agents";
import { getDb } from "@/db/client";
import { getSessionUser } from "@/lib/auth/session";

/** Only hides the link: the settings page checks for itself. */
async function AdminRail() {
  const user = await getSessionUser();
  return <Rail admin={Boolean(user) && (await getAgentRole(getDb(), user!.email)) === "admin"} />;
}

export default function TeamLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      {/* The same bar stands in while the role is read, so nothing moves. */}
      <Suspense fallback={<Rail admin={false} />}>
        <AdminRail />
      </Suspense>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col [&>section]:my-6 [&>section]:px-4">{children}</div>
    </div>
  );
}
