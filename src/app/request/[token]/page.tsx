import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { TicketHeader } from "@/components/forum/header";
import { ThreadView, threadParams } from "@/components/forum/thread";
import { Badge } from "@/components/ui/badge";
import { pageTitle } from "@/components/ui/styles";
import { getDb } from "@/db/client";
import { loadThread } from "@/db/thread";
import { closeStale, getGuestTicket } from "@/db/tickets";
import { STATUS_LABEL } from "@/lib/tickets/rules";
import { replyToRequest } from "../../contact/actions";

// The address is the key to this page, so it must not be passed on or indexed.
export const metadata: Metadata = { title: "Your request", robots: { index: false }, referrer: "no-referrer" };

// Sent in one piece, so a link to one reply can scroll to it.
export const instant = false;

export default async function RequestPage({ params, searchParams }: PageProps<"/request/[token]">) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  await connection();
  const db = getDb();
  await closeStale(db);
  const ticket = await getGuestTicket(db, token);
  if (!ticket) {
    return (
      <section className="mx-auto max-w-md">
        <h1 className={pageTitle}>This link has expired</h1>
        <p className="mt-2">Please <Link href="/contact" className="underline">send us a new message</Link>.</p>
      </section>
    );
  }
  const { sort, openReply } = threadParams(query);
  const thread = await loadThread(db, ticket.id, { userId: null, files: true }, { shortNames: false, sort });
  const closed = ticket.status === "closed";
  return (
    <section className="mx-auto max-w-3xl">
      <TicketHeader by={thread.question.name ?? ""} title={`Your request #${ticket.id}`} status={<Badge tone={ticket.status === "waiting" ? "warning" : "neutral"}>{STATUS_LABEL[ticket.status]}</Badge>} createdAt={ticket.createdAt} />
      <ThreadView
        thread={thread}
        sort={sort}
        path={`/request/${encodeURIComponent(token)}`}
        openReply={openReply}
        forum={null}
        reply={closed ? null : { action: replyToRequest, hidden: { token }, files: false, note: null }}
        fileSuffix={`?token=${encodeURIComponent(token)}`}
        notice={closed ? <p>This request is closed. Please <Link href="/contact" className="underline">send us a new message</Link> if you need more help.</p> : null}
      />
    </section>
  );
}
