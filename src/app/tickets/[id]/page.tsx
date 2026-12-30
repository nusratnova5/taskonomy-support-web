import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TicketHeader } from "@/components/forum/header";
import { SentNotice } from "@/components/forum/sent";
import { MarkSolved } from "@/components/forum/solved";
import { ThreadView, threadParams } from "@/components/forum/thread";
import { Rating } from "@/components/tickets/rating";
import { TicketTools } from "@/components/tickets/tools";
import { Badge } from "@/components/ui/badge";
import { getDb } from "@/db/client";
import { isPublic } from "@/db/forum";
import { loadThread } from "@/db/thread";
import { closeStale, getMyTicket, markMineRead } from "@/db/tickets";
import { requireUser } from "@/lib/auth/session";
import { rowId } from "@/lib/form";
import { ticketHref } from "@/lib/forum/query";
import { SOLVED_NOTE, STATUS_LABEL } from "@/lib/tickets/rules";
import { submitReply } from "../actions";

export const metadata: Metadata = { title: "Ticket", robots: { index: false } };

// Sent in one piece, so a link to one reply can scroll to it.
export const instant = false;

export default async function TicketPage({ params, searchParams }: PageProps<"/tickets/[id]">) {
  const [{ id: text }, query] = await Promise.all([params, searchParams]);
  const { sort, openReply } = threadParams(query);
  const id = rowId.safeParse(text);
  const db = getDb();
  if (id.success && (await isPublic(db, id.data))) redirect(ticketHref({ id: id.data, visibility: "public" }, openReply ?? undefined));
  const user = await requireUser(id.success ? ticketHref({ id: id.data, visibility: "private" }, openReply ?? undefined) : "/tickets");
  if (!id.success) notFound();
  await closeStale(db);
  const ticket = await getMyTicket(db, user.id, id.data);
  if (!ticket) notFound();
  const thread = await loadThread(db, ticket.id, { userId: user.id, files: true }, { shortNames: false, sort });
  await markMineRead(db, user.id, ticket.id);
  const closed = ticket.status === "closed";
  const finished = closed || ticket.status === "solved";

  return (
    <section>
      {query.sent === "1" && thread.count === 0 && !finished && <SentNotice email={user.email} isPublic={false} />}
      <TicketHeader back={{ href: "/tickets", label: "My tickets" }} by={thread.question.name ?? ""} title={ticket.subject} status={<Badge tone={ticket.status === "waiting" ? "warning" : "neutral"}>{STATUS_LABEL[ticket.status]}</Badge>} createdAt={ticket.createdAt} topic={`Private ticket #${ticket.id}`} />
      <ThreadView
        thread={thread}
        sort={sort}
        path={`/tickets/${ticket.id}`}
        openReply={openReply}
        forum={null}
        finished={finished}
        reply={closed ? null : { action: submitReply, hidden: { id: String(ticket.id) }, files: true, note: null }}
        notice={
          closed ? <p>This ticket is closed. <Link href="/tickets/new" className="underline">Send a new question</Link> if you need more help.</p>
          : finished ? <p>{SOLVED_NOTE}</p>
          : null
        }
        actions={
          <>
            {!finished && <MarkSolved id={ticket.id} />}
            <TicketTools id={ticket.id} visibility="private" />
          </>
        }
      />
      {finished && (thread.teamReplied || ticket.rating !== null) && <Rating id={ticket.id} rating={ticket.rating} />}
    </section>
  );
}
