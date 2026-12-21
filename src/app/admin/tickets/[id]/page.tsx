import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Inbox } from "@/components/inbox/inbox";
import { rowId } from "@/lib/form";

export const metadata: Metadata = { title: "Ticket (team)", robots: { index: false } };

export default function TeamTicketPage({ params, searchParams }: PageProps<"/admin/tickets/[id]">) {
  return (
    <Suspense fallback={<p className="p-4">Loading…</p>}>
      <Ticket params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Ticket({ params, searchParams }: PageProps<"/admin/tickets/[id]">) {
  const id = rowId.safeParse((await params).id);
  if (!id.success) notFound();
  return <Inbox searchParams={searchParams} ticketId={id.data} />;
}
