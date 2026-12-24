import { CircleCheck, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminLoading, AdminPage } from "@/components/ui/admin-page";
import { StatusBadge } from "@/components/status-badge";
import { Panel } from "@/components/ui/panel";
import { getDb } from "@/db/client";
import { requirePage } from "@/lib/auth/session";
import { runChecks } from "@/lib/status/checks";
import { headline } from "@/lib/status/states";
import { AutoRefresh } from "./refresh";

export const metadata: Metadata = { title: "Status (team)", robots: { index: false } };

const EVERY = 30;

export default function StatusPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Checks />
    </Suspense>
  );
}

async function Checks() {
  await connection();
  await requirePage("status");
  const { checks, overall, checkedAt } = await runChecks(getDb());
  const fine = overall === "operational";
  const Icon = fine ? CircleCheck : TriangleAlert;
  return (
    <AdminPage title="Status" description="Whether the support site is working right now. If something is wrong, it says what to do.">
      <AutoRefresh seconds={EVERY} />
      <Panel className="flex items-center gap-4">
        <Icon aria-hidden className={`size-9 shrink-0 ${fine ? "text-brand" : overall === "down" ? "text-danger" : "text-warning"}`} />
        <p className="text-xl font-semibold text-balance">{headline(overall)}</p>
      </Panel>
      <ul className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(20rem,100%),1fr))] gap-4">
        {checks.map((check) => (
          <li key={check.name} className="flex items-center justify-between gap-3 rounded-panel border border-border bg-surface p-6">
            <span className="min-w-0">
              <span className="block break-words font-medium">{check.name}</span>
              <span className="block text-sm text-muted-foreground break-words">{check.detail}</span>
            </span>
            <StatusBadge state={check.state} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">
        Checked automatically at <time dateTime={checkedAt.toISOString()}>{checkedAt.toLocaleTimeString("en-GB", { timeZone: "Asia/Dhaka" })}</time>, and again every {EVERY} seconds while this page is open.
      </p>
    </AdminPage>
  );
}
