import { Ticket as TicketIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { RowLink } from "@/components/ui/row-link";
import { sectionTitle } from "@/components/ui/styles";
import { LocalTime } from "@/components/local-time";
import { getDb } from "@/db/client";
import { closeStale, listMyTickets } from "@/db/tickets";
import { requireUser } from "@/lib/auth/session";
import { askerLabel, publicStatus } from "@/lib/forum/public";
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
      <PageHeader title="My tickets" description={list.length > 0 && "Questions you sent us. Open one to read our answer or add something."} actions={list.length > 0 && <Link href="/tickets/new" className={buttonClass()}>Get help</Link>} />
      {list.length === 0 && (
        <div className="flex flex-col items-center rounded-panel border border-border bg-surface px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-tint text-brand">
            <TicketIcon aria-hidden className="size-6" />
          </span>
          <h2 className={`mt-4 ${sectionTitle}`}>No tickets yet</h2>
          <p className="mt-1 max-w-md text-balance text-muted-foreground">A ticket is a question you send to our team. You can read our answers here. Many answers are already in the guides.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/tickets/new" className={buttonClass()}>Get help</Link>
            <Link href="/docs" className={buttonClass("secondary")}>Browse guides</Link>
          </div>
        </div>
      )}
      <ul className="divide-y divide-border border-y border-border empty:hidden">
        {list.map((ticket) => (
          <li key={ticket.id}>
            <RowLink
              href={ticketHref(ticket)}
              title={`#${ticket.id} ${ticket.subject}`}
              meta={
                <>
                  <Badge tone={ticket.status === "waiting" ? "warning" : ticket.status === "open" ? "brand" : "neutral"}>{ticket.visibility === "public" ? askerLabel(publicStatus(ticket)) : STATUS_LABEL[ticket.status]}</Badge>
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
