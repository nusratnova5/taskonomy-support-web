import { AdminLoading, AdminPage } from "@/components/ui/admin-page";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { RowLink } from "@/components/ui/row-link";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { allEntries } from "@/db/updates-admin";
import { requirePage } from "@/lib/auth/session";
import { day } from "@/lib/dates";

export const metadata: Metadata = { title: "Changelog (team)", robots: { index: false } };

export default function ChangelogPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Entries />
    </Suspense>
  );
}

async function Entries() {
  await requirePage("changelog");
  const entries = await allEntries(getDb());
  return (
    <AdminPage
      title="Changelog"
      description="What changed in Taskonomy, as customers see it on the What's new page."
      actions={
        <Link href="/team/changelog/new" className={buttonClass()}>
          <Plus aria-hidden className="size-4" /> Add update
        </Link>
      }
    >
      <Panel>
        {entries.length === 0 && <p className="text-muted-foreground">No updates yet.</p>}
        <ul className="divide-y divide-border">
          {entries.map((entry) => (
            <li key={entry.id}>
              <RowLink
                href={`/team/changelog/${entry.id}`}
                title={entry.title}
                meta={
                  <>
                    <span>{day(entry.releasedOn)}</span>
                    {entry.status === "draft" && <Badge>Draft</Badge>}
                  </>
                }
              />
            </li>
          ))}
        </ul>
      </Panel>
    </AdminPage>
  );
}
