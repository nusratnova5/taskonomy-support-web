import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading, AdminPage } from "@/components/ui/admin-page";
import { requireAgent } from "@/lib/auth/session";
import { AccountPanels } from "@/app/account/panels";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default function TeamAccountPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <TeamAccount />
    </Suspense>
  );
}

async function TeamAccount() {
  const user = await requireAgent();
  return (
    <AdminPage title="Account" description={user.email}>
      <AccountPanels user={user} team />
    </AdminPage>
  );
}
