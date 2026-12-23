import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { LimitRow } from "@/components/limits/limit-row";
import { LocalTime } from "@/components/local-time";
import { AdminLoading, AdminPage, CardHeader } from "@/components/ui/admin-page";
import { Panel } from "@/components/ui/panel";
import { getDb } from "@/db/client";
import { limitChanges, readLimits } from "@/db/limits";
import { requireAgent } from "@/lib/auth/session";
import { LIMIT_KEYS, LIMITS } from "@/lib/limits";
import { changeLimits } from "./actions";

export const metadata: Metadata = { title: "Limits", robots: { index: false } };

export default function LimitsPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Limits />
    </Suspense>
  );
}

async function Limits() {
  const me = await requireAgent();
  if (me.role !== "admin") notFound();
  const [limits, changes] = await Promise.all([readLimits(getDb()), limitChanges(getDb())]);
  return (
    <AdminPage title="Limits" description="How much one customer can post. Changes apply straight away.">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel>
          <CardHeader title="For each customer" />
          <ActionForm action={changeLimits} submit="Save" done="Saved." fieldsKey={JSON.stringify(limits)}>
            {/* One child, so the form's own spacing does not come between the rows. */}
            <div>{LIMIT_KEYS.map((key) => <LimitRow key={key} name={key} limit={limits[key]} />)}</div>
          </ActionForm>
          <p className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">
            Answers from the team are never limited. Sign-in, emails, the contact form, uploads and search have fixed limits that protect the site.
          </p>
        </Panel>
        <Panel>
          <CardHeader title="Recent changes" />
          {changes.length === 0 && <p className="text-sm text-muted-foreground">Nothing has been changed yet.</p>}
          <ol className="space-y-3 text-sm empty:hidden">
            {changes.map((change) => (
              <li key={change.id} className="break-words">
                <span className="block font-medium">{LIMITS[change.key]?.label ?? change.key}</span>
                {change.change}
                <span className="block text-muted-foreground">{change.actor} · <LocalTime iso={change.at.toISOString()} /></span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </AdminPage>
  );
}
