import { pageTitle, sectionTitle } from "@/components/ui/styles";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { report } from "@/db/reports";
import { requireAgent } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Reports", robots: { index: false } };

const PERIODS = [7, 30, 90];

export default function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Reports searchParams={searchParams} />
    </Suspense>
  );
}

const hours = (value: number | null) =>
  value === null ? "No data" : value < 48 ? `${value.toFixed(1)} hours` : `${(value / 24).toFixed(1)} days`;

async function Reports({ searchParams }: Pick<PageProps<"/admin/reports">, "searchParams">) {
  await requireAgent();
  const asked = Number((await searchParams).days);
  const days = PERIODS.includes(asked) ? asked : 30;
  const data = await report(getDb(), days);
  const facts = [
    ["New tickets", String(data.created)],
    ["Waiting for an answer now", String(data.open)],
    ["Typical first reply", hours(data.firstReplyHours)],
    ["Typical time to solve", hours(data.solveHours)],
    ["Customer rating", data.rating === null ? "No data" : `${data.rating.toFixed(1)} of 5 (${data.ratings})`],
  ];
  return (
    <section className="mx-auto max-w-2xl">
      <Link href="/admin" className="text-sm underline">All tickets</Link>
      <h1 className={`mt-2 ${pageTitle}`}>Reports</h1>
      <nav aria-label="Period" className="mt-2 flex gap-4 text-sm">
        {PERIODS.map((period) => (
          <Link key={period} href={`/admin/reports?days=${period}`} aria-current={period === days ? "page" : undefined} className={period === days ? "font-bold" : "underline"}>
            {period} days
          </Link>
        ))}
      </nav>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {facts.map(([name, value]) => (
          <div key={name} className="rounded-panel border border-border p-4">
            <dt className="text-sm text-muted-foreground">{name}</dt>
            <dd className="text-xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <h2 className={`mt-8 ${sectionTitle}`}>Searches that found nothing</h2>
      {data.noResults.length === 0 && <p className="text-muted-foreground">None.</p>}
      <ul className="divide-y divide-border">
        {data.noResults.map((row) => (
          <li key={row.query} className="flex justify-between gap-3 py-2">
            <span className="break-all">{row.query}</span>
            <span className="shrink-0">{row.times}×</span>
          </li>
        ))}
      </ul>
      <h2 className={`mt-8 ${sectionTitle}`}>Guide ratings, most unhelpful first</h2>
      {data.guides.length === 0 && <p className="text-muted-foreground">No votes yet.</p>}
      <ul className="divide-y divide-border">
        {data.guides.map((guide) => (
          <li key={guide.id} className="flex justify-between gap-3 py-2">
            <Link href={`/admin/content/guides/${guide.id}`} className="underline">{guide.title}</Link>
            <span className="shrink-0">{guide.helpful} yes, {guide.unhelpful} no</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
