import { Plus, Ticket as TicketIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { RowLink } from "@/components/ui/row-link";
import { sectionTitle } from "@/components/ui/styles";
import { LocalTime } from "@/components/local-time";
import { TicketTools } from "@/components/tickets/tools";
import { getDb } from "@/db/client";
import { closeStale, listMyTickets } from "@/db/tickets";
import { readParams } from "@/lib/params";
import { requireUser } from "@/lib/auth/session";
import { askerLabel, publicStatus } from "@/lib/forum/public";
import { ticketHref } from "@/lib/forum/query";
import { STATUS_LABEL } from "@/lib/tickets/rules";

export const metadata: Metadata = { title: "My tickets", robots: { index: false } };

export default function TicketsPage({ searchParams }: PageProps<"/tickets">) {
  return (
    <Suspense fallback={<p className="late">Loading…</p>}>
      <Tickets searchParams={searchParams} />
    </Suspense>
  );
}

async function Tickets({ searchParams }: Pick<PageProps<"/tickets">, "searchParams">) {
  const page = readParams(await searchParams).number("page") ?? 1;
  const user = await requireUser("/tickets");
  await closeStale(getDb());
  const { active, done, more } = await listMyTickets(getDb(), user.id, Math.min(page, 50));
  const count = active.length + done.length;
  return (
    <section>
      <PageHeader title="My tickets" description={count > 0 && "Questions you sent us. Open one to read our answer or add something."} actions={count > 0 && <NewTicket />} />
      {count === 0 && (
        <div className="flex flex-col items-center rounded-panel border border-border bg-surface px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-tint text-brand">
            <TicketIcon aria-hidden className="size-6" />
          </span>
          <h2 className={`mt-4 ${sectionTitle}`}>No tickets yet</h2>
          <p className="mt-1 max-w-md text-balance text-muted-foreground">A ticket is a question you send to our team. You can read our answers here. Many answers are already in the guides.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <NewTicket />
            <Link href="/docs" className={buttonClass("secondary")}>Browse guides</Link>
          </div>
        </div>
      )}
      {active.length > 0 && <TicketList list={active} />}
      {done.length > 0 && (
        <>
          {active.length > 0 && <h2 className={`mt-8 mb-2 ${sectionTitle}`}>Solved and closed</h2>}
          <TicketList list={done} />
        </>
      )}
      {more && (
        <p className="mt-4 text-center text-sm">
          <Link href={`/tickets?page=${Math.min(page, 50) + 1}`} scroll={false} className="rounded-control underline">Load more</Link>
        </p>
      )}
    </section>
  );
}

function TicketList({ list }: { list: Awaited<ReturnType<typeof listMyTickets>>["active"] }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {list.map((ticket) => (
        <li key={ticket.id}>
          {/* The tint is on this box, not the `li`: its rounded corners would curve the divider line. */}
          <div className="-mx-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-field px-3 transition-colors duration-[120ms] hover:bg-tint">
            <div className="min-w-0 flex-1 basis-72">
              <RowLink
                arrow={false}
                tint={false}
                href={ticketHref(ticket)}
                title={`#${ticket.id} ${ticket.subject}`}
                unread={ticket.hasNewReply}
                meta={
                  <>
                    {ticket.hasNewReply && <Badge tone="solid">New reply</Badge>}
                    <Badge tone={ticket.status === "waiting" ? "warning" : ticket.status === "open" ? "brand" : "neutral"}>{ticket.visibility === "public" ? askerLabel(publicStatus(ticket)) : STATUS_LABEL[ticket.status]}</Badge>
                    <LocalTime iso={ticket.updatedAt.toISOString()} />
                  </>
                }
              />
            </div>
            <TicketTools id={ticket.id} visibility={ticket.visibility} stay />
          </div>
        </li>
      ))}
    </ul>
  );
}

function NewTicket() {
  return (
    <Link href="/tickets/new" className={buttonClass()}>
      <Plus aria-hidden className="size-4" />
      New ticket
    </Link>
  );
}
