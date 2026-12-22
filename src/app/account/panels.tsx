import { eq } from "drizzle-orm";
import { Panel } from "@/components/ui/panel";
import { sectionTitle } from "@/components/ui/styles";
import { getAgentRole } from "@/db/agents";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import type { SessionUser } from "@/lib/auth/session";
import { PasswordForm, SecondStep } from "./forms";

/** The password and two-step cards, shared by the customer page and the team's own copy. */
export async function AccountPanels({ user }: { user: SessionUser }) {
  const db = getDb();
  const [role, [row]] = await Promise.all([
    getAgentRole(db, user.email),
    db.select({ secondStep: users.twoFactorEnabled }).from(users).where(eq(users.id, user.id)),
  ]);
  return (
    <div className="mt-6 grid items-start gap-4 md:grid-cols-2">
      <Panel>
        <h2 className={sectionTitle}>Change password</h2>
        <PasswordForm />
      </Panel>
      {role && (
        <Panel>
          <h2 className={sectionTitle}>Two-step sign-in</h2>
          <SecondStep enabled={Boolean(row?.secondStep)} />
        </Panel>
      )}
    </div>
  );
}
