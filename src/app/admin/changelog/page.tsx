import { pageTitle } from "@/components/ui/styles";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { allEntries } from "@/db/updates-admin";
import { requireAgent } from "@/lib/auth/session";
import { day } from "@/lib/dates";

export const metadata: Metadata = { title: "Changelog (team)", robots: { index: false } };

export default function ChangelogAdminPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Entries />
    </Suspense>
  );
}

async function Entries() {
  await requireAgent();
  const entries = await allEntries(getDb());
  return (
    <section className="mx-auto max-w-2xl">
      <Link href="/admin" className="text-sm underline">All tickets</Link>
      <div className="mt-2 flex items-center justify-between">
        <h1 className={pageTitle}>Changelog</h1>
        <Link href="/admin/changelog/new" className="underline">Add new</Link>
      </div>
      <ul className="mt-4 divide-y divide-border">
        {entries.map((entry) => (
          <li key={entry.id} className="flex justify-between gap-3 py-2">
            <span>
              <Link href={`/admin/changelog/${entry.id}`} className="underline">{entry.title}</Link>
              <span className="ml-2 text-sm text-muted-foreground">{day(entry.releasedOn)}</span>
            </span>
            {entry.status === "draft" && <span className="shrink-0 rounded bg-muted px-2 text-sm">Draft</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
