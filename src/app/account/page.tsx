import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthPanel } from "@/components/auth-panel";
import { formLead, sectionTitle } from "@/components/ui/styles";
import { getAgentRole } from "@/db/agents";
import { getDb } from "@/db/client";
import { requireUser } from "@/lib/auth/session";
import { PasswordForm } from "./forms";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default function AccountPage() {
  return (
    <AuthPanel title="Account">
      <Suspense fallback={<p className="mt-4 late">Loading…</p>}>
        <Account />
      </Suspense>
    </AuthPanel>
  );
}

async function Account() {
  const user = await requireUser("/account");
  // The team has its own copy inside the team area.
  if (await getAgentRole(getDb(), user.email)) redirect("/team/account");
  return (
    <>
      <p className={`${formLead} break-words`}>{user.email}</p>
      <p className={formLead}>This is your support account. A new password here does not change the one you use for Taskonomy itself.</p>
      <h2 className={`mt-8 mb-4 ${sectionTitle}`}>Change password</h2>
      <PasswordForm />
    </>
  );
}
