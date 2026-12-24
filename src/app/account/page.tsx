import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { pageTitle } from "@/components/ui/styles";
import { getAgentRole } from "@/db/agents";
import { getDb } from "@/db/client";
import { requireUser } from "@/lib/auth/session";
import { AccountPanels } from "./panels";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default function AccountPage() {
  return (
    <section>
      <h1 className={pageTitle}>Account</h1>
      <Suspense fallback={<p className="mt-4 late">Loading…</p>}>
        <Account />
      </Suspense>
    </section>
  );
}

async function Account() {
  const user = await requireUser("/account");
  // The team has its own copy inside the team area.
  if (await getAgentRole(getDb(), user.email)) redirect("/team/account");
  return (
    <>
      <p className="mt-2 break-words text-muted-foreground">{user.email}</p>
      <p className="mt-2 max-w-prose text-muted-foreground">This is your support account. A new password here does not change the one you use for Taskonomy itself.</p>
      <AccountPanels user={user} />
    </>
  );
}
