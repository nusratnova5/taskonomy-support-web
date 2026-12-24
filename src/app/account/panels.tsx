import { eq } from "drizzle-orm";
import { Panel } from "@/components/ui/panel";
import { sectionTitle } from "@/components/ui/styles";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import type { SessionUser } from "@/lib/auth/session";
import { PasswordForm, SecondStep } from "./forms";

async function TwoStepPanel({ userId }: { userId: string }) {
  const [row] = await getDb().select({ enabled: users.twoFactorEnabled }).from(users).where(eq(users.id, userId));
  return (
    <Panel>
      <h2 className={sectionTitle}>Two-step sign-in</h2>
      <SecondStep enabled={Boolean(row?.enabled)} />
    </Panel>
  );
}

/** Shared by the customer page and the team's own copy. Two-step sign-in is only offered to the team. */
export function AccountPanels({ user, team = false }: { user: SessionUser; team?: boolean }) {
  return (
    <div className="mt-6 grid items-start gap-4 md:grid-cols-2">
      <Panel>
        <h2 className={sectionTitle}>Change password</h2>
        <PasswordForm />
      </Panel>
      {team && <TwoStepPanel userId={user.id} />}
    </div>
  );
}
