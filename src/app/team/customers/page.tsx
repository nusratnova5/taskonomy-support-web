import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLoading, AdminPage } from "@/components/ui/admin-page";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { chip, quietField } from "@/components/ui/styles";
import { getDb } from "@/db/client";
import { CUSTOMERS_PER_PAGE, listCustomers } from "@/db/customers";
import { requirePage } from "@/lib/auth/session";
import { day } from "@/lib/dates";
import { readParams } from "@/lib/params";

export const metadata: Metadata = { title: "Customers", robots: { index: false } };

export default function CustomersPage({ searchParams }: PageProps<"/team/customers">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Customers searchParams={searchParams} />
    </Suspense>
  );
}

/** The address of this page with one setting changed; settings that are off are left out. */
function href(q: string, blocked: boolean, page: number) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (blocked) params.set("blocked", "1");
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `/team/customers${query ? `?${query}` : ""}`;
}

async function Customers({ searchParams }: Pick<PageProps<"/team/customers">, "searchParams">) {
  const agent = await requirePage("customers");
  const params = await searchParams;
  const q = readParams(params).text("q").slice(0, 100);
  const blocked = params.blocked === "1";
  const asked = Number(params.page);
  const page = Number.isInteger(asked) && asked > 0 ? asked : 1;
  const { rows, total, counts } = await listCustomers(getDb(), { q, page, blocked }, agent);
  const pages = Math.max(1, Math.ceil(total / CUSTOMERS_PER_PAGE));
  return (
    <AdminPage title="Customers" description="Everyone with an account. Open one to see their tickets or block them.">
      <form action="/team/customers" className="mb-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-64">
          <span className="sr-only">Search customers</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input type="search" name="q" defaultValue={q} placeholder="Search by name or email…" maxLength={100} className={`${quietField} py-2 pl-9`} />
        </label>
        {blocked && <input type="hidden" name="blocked" value="1" />}
      </form>
      {/* Two views of the same list; the counts follow the search, so an empty tab is known before opening it. */}
      <nav aria-label="Customers" className="mb-4 flex items-center gap-2">
        {([[false, "All", counts.all], [true, "Blocked", counts.blocked]] as const).map(([view, label, n]) => (
          <Link key={label} href={href(q, view, 1)} aria-current={view === blocked ? "page" : undefined} className={chip(view === blocked)}>
            {label} <span className="tabular-nums opacity-70">{n}</span>
          </Link>
        ))}
      </nav>
      <Panel>
        {rows.length === 0 && (
          <p className="text-muted-foreground">
            {blocked ? (q ? "No blocked customers match this search." : "Nobody is blocked.") : q ? "No customers match this search." : "No customers yet."}{" "}
            {(blocked || q) && <Link href={href(blocked && q ? q : "", false, 1)} className="text-brand underline-offset-2 hover:underline">{blocked ? "Show all customers" : "Clear search"}</Link>}
          </p>
        )}
        <ul className="divide-y divide-border">
          {rows.map((row) => (
            <li key={row.id}>
              <Link href={`/team/customers/${row.id}`} className="-mx-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-field px-3 py-3 transition-colors duration-[120ms] hover:bg-tint">
                <span className="min-w-0 flex-1 basis-56">
                  <span className="block truncate font-medium">{row.name || row.email}</span>
                  {row.name && <span className="block truncate text-sm text-muted-foreground">{row.email}</span>}
                </span>
                <span className="flex items-center gap-2">
                  {row.blockedAt && <Badge tone="danger">Blocked</Badge>}
                </span>
                <span className="w-24 text-sm text-muted-foreground">{row.tickets} {row.tickets === 1 ? "ticket" : "tickets"}</span>
                <span className="w-44 text-sm text-muted-foreground max-sm:hidden">Joined {day(row.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
      {/* The tabs above already give the count, so this only appears when there is more than one page. */}
      {pages > 1 && (
        <nav aria-label="Pages" className="sticky bottom-0 -mx-1 mt-4 flex items-center justify-between rounded-field bg-background/90 px-1 py-2 text-sm text-muted-foreground backdrop-blur">
          <span>Page {Math.min(page, pages)} of {pages}</span>
          <span className="flex items-center gap-2">
            {page > 1 && <Link href={href(q, blocked, page - 1)} className={buttonClass("secondary", false, "sm")}><ChevronLeft aria-hidden className="size-3.5" /> Previous</Link>}
            {page < pages && <Link href={href(q, blocked, page + 1)} className={buttonClass("secondary", false, "sm")}>Next <ChevronRight aria-hidden className="size-3.5" /></Link>}
          </span>
        </nav>
      )}
    </AdminPage>
  );
}
