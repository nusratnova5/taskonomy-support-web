import { Panel } from "@/components/ui/panel";
import { pageTitle, sectionTitle } from "@/components/ui/styles";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { Suspense } from "react";
import { getAgentRole } from "@/db/agents";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { PasswordForm, SecondStep } from "./forms";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default function AccountPage() {
  return (
    <section className="mx-auto max-w-sm">
      <h1 className={pageTitle}>Account</h1>
      <Suspense fallback={<p className="mt-4">Loading…</p>}>
        <Account />
      </Suspense>
    </section>
  );
}

async function Account() {
  const user = await requireUser("/account");
  const db = getDb();
  const [role, [row]] = await Promise.all([
    getAgentRole(db, user.email),
    db.select({ secondStep: users.twoFactorEnabled }).from(users).where(eq(users.id, user.id)),
  ]);
  return (
    <>
      <p className="mt-2 break-words text-muted-foreground">{user.email}</p>
      <Panel className="mt-6">
        <h2 className={sectionTitle}>Change password</h2>
        <PasswordForm />
      </Panel>
      {role && (
        <Panel className="mt-4">
          <h2 className={sectionTitle}>Two-step sign-in</h2>
          <SecondStep enabled={Boolean(row?.secondStep)} />
        </Panel>
      )}
    </>
  );
}
