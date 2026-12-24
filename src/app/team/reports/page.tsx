import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLoading, AdminPage, CardHeader } from "@/components/ui/admin-page";
import { Panel } from "@/components/ui/panel";
import { chip } from "@/components/ui/styles";
import { getDb } from "@/db/client";
import { report } from "@/db/reports";
import { requirePage } from "@/lib/auth/session";
import { duration } from "@/lib/dates";

export const metadata: Metadata = { title: "Reports", robots: { index: false } };

const PERIODS = [7, 30, 90];

export default function ReportsPage({ searchParams }: PageProps<"/team/reports">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Reports searchParams={searchParams} />
    </Suspense>
  );
}

async function Reports({ searchParams }: Pick<PageProps<"/team/reports">, "searchParams">) {
  await requirePage("reports");
  const asked = Number((await searchParams).days);
  const days = PERIODS.includes(asked) ? asked : 30;
  const data = await report(getDb(), days);
  const facts = [
    ["New tickets", String(data.created)],
    ["Waiting for an answer now", String(data.open)],
    ["Typical first reply", duration(data.firstReplyHours)],
    ["Typical time to solve", duration(data.solveHours)],
    ["Customer rating", data.rating === null ? "No data" : `${data.rating.toFixed(1)} of 5 (${data.ratings} ${data.ratings === 1 ? "rating" : "ratings"})`],
  ];
  return (
    <AdminPage
      title="Reports"
      description="How the team is doing, and where the support site falls short."
      actions={
        <nav aria-label="Period" className="flex gap-2">
          {PERIODS.map((period) => (
            <Link key={period} href={`/team/reports?days=${period}`} aria-current={period === days ? "page" : undefined} className={chip(period === days)}>
              {period} days
            </Link>
          ))}
        </nav>
      }
    >
      <dl className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
        {facts.map(([name, value]) => (
          <Panel key={name}>
            <dt className="text-sm text-muted-foreground">{name}</dt>
            <dd className="mt-1 text-2xl font-semibold">{value}</dd>
          </Panel>
        ))}
      </dl>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel>
          <CardHeader title="Searches that found nothing" />
          {data.noResults.length === 0 && <p className="text-sm text-muted-foreground">None.</p>}
          <ul className="divide-y divide-border">
            {data.noResults.map((row) => (
              <li key={row.query} className="flex justify-between gap-3 py-2">
                <span className="break-all">{row.query}</span>
                <span className="shrink-0 text-muted-foreground">{row.times}×</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <CardHeader title="Guide ratings" />
          <p className="-mt-2 mb-3 text-sm text-muted-foreground">Most unhelpful first.</p>
          {data.guides.length === 0 && <p className="text-sm text-muted-foreground">No votes yet.</p>}
          <ul className="divide-y divide-border">
            {data.guides.map((guide) => (
              <li key={guide.id} className="flex justify-between gap-3 py-2">
                <Link href={`/team/content/guides/${guide.id}`} className="font-medium hover:text-brand">{guide.title}</Link>
                <span className="shrink-0 text-muted-foreground">{guide.helpful} yes, {guide.unhelpful} no</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel className="lg:col-span-2">
          <CardHeader title="What readers said was missing" />
          {data.comments.length === 0 && <p className="text-sm text-muted-foreground">Nothing yet. Readers are asked when they say a guide did not help.</p>}
          <ul className="divide-y divide-border">
            {data.comments.map((row) => (
              <li key={row.id} className="py-2">
                <p className="break-words whitespace-pre-wrap">{row.comment}</p>
                <Link href={`/team/content/guides/${row.guide}`} className="text-sm text-muted-foreground hover:text-brand">{row.title}</Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </AdminPage>
  );
}
