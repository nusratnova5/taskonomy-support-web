import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { RowLink } from "@/components/ui/row-link";
import { LocalTime } from "@/components/local-time";
import { getDb } from "@/db/client";
import { closeStale, listMyTickets } from "@/db/tickets";
import { requireUser } from "@/lib/auth/session";
import { ticketHref } from "@/lib/forum/query";
import { STATUS_LABEL } from "@/lib/tickets/rules";

export const metadata: Metadata = { title: "My tickets", robots: { index: false } };

export default function TicketsPage() {
  return (
    <Suspense fallback={<p className="late">Loading…</p>}>
      <Tickets />
    </Suspense>
  );
}

async function Tickets() {
  const user = await requireUser("/tickets");
  await closeStale(getDb());
  const list = await listMyTickets(getDb(), user.id);
  return (
    <section>
      <PageHeader title="My tickets" actions={<Link href="/tickets/new" className={buttonClass()}>New ticket</Link>} />
      {list.length === 0 && (
        <p className="text-muted-foreground">
          No tickets yet. <Link href="/" className="text-brand underline">Search the docs</Link>, or send a new ticket.
        </p>
      )}
      <ul className="divide-y divide-border border-y border-border empty:hidden">
        {list.map((ticket) => (
          <li key={ticket.id}>
            <RowLink
              href={ticketHref(ticket)}
              title={`#${ticket.id} ${ticket.subject}`}
              meta={
                <>
                  <Badge tone={ticket.status === "waiting" ? "warning" : ticket.status === "open" ? "brand" : "neutral"}>{STATUS_LABEL[ticket.status]}</Badge>
                  <Badge>{ticket.visibility === "public" ? "Public" : "Private"}</Badge>
                  <LocalTime iso={ticket.updatedAt.toISOString()} />
                </>
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
