import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { when } from "@/components/conversation";
import { getDb } from "@/db/client";
import { closeStale, listMyTickets } from "@/db/tickets";
import { requireUser } from "@/lib/auth/session";
import { STATUS_LABEL } from "@/lib/tickets/rules";

export const metadata: Metadata = { title: "My tickets", robots: { index: false } };

export default function TicketsPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Tickets />
    </Suspense>
  );
}

async function Tickets() {
  const user = await requireUser("/tickets");
  await closeStale(getDb());
  const list = await listMyTickets(getDb(), user.id);
  return (
    <section className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My tickets</h1>
        <Link href="/tickets/new" className="rounded-md bg-brand px-4 py-2 font-medium text-brand-foreground">New ticket</Link>
      </div>
      {list.length === 0 && <p className="mt-4 text-muted-foreground">No tickets yet.</p>}
      <ul className="mt-4 divide-y divide-border">
        {list.map((ticket) => (
          <li key={ticket.id} className="py-3">
            <Link href={`/tickets/${ticket.id}`} className="underline">#{ticket.id} {ticket.subject}</Link>
            <p className="text-sm text-muted-foreground">{STATUS_LABEL[ticket.status]} · {when(ticket.updatedAt)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
