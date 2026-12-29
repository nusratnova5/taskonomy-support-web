import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ActionForm } from "@/components/action-form";
import { TicketHeader } from "@/components/forum/header";
import { SentNotice } from "@/components/forum/sent";
import { MarkSolved } from "@/components/forum/solved";
import { PublicStatusBadge } from "@/components/forum/status";
import { ThreadView, threadParams } from "@/components/forum/thread";
import { Rating } from "@/components/tickets/rating";
import { buttonClass } from "@/components/ui/button";
import { canOpen } from "@/db/agent-tickets";
import { getAgent } from "@/db/agents";
import { getDb } from "@/db/client";
import { getForumTicket } from "@/db/forum";
import type { ThreadSort } from "@/db/thread";
import { markMineRead, myRating } from "@/db/tickets";
import { getSessionUser } from "@/lib/auth/session";
import { rowId } from "@/lib/form";
import { HELP } from "@/lib/site";
import { SOLVED_NOTE } from "@/lib/tickets/rules";
import { clip } from "@/lib/text";
import { makeMyTicketPrivate, postReply } from "../actions";

// Rendered in full on the server, so it reads without JavaScript. proxy.ts answers 404 for a missing page.
export const instant = false;

/** Read once per visit, for the title and the page. A private ticket and a missing one end the same way. */
const load = cache(async (text: string, sort: ThreadSort) => {
  const id = rowId.safeParse(text);
  if (!id.success) notFound();
  const user = await getSessionUser();
  const ticket = await getForumTicket(getDb(), id.data, user?.id ?? null, sort);
  if (!ticket) notFound();
  return { user, ticket };
});

export async function generateMetadata({ params, searchParams }: PageProps<"/community/[id]">): Promise<Metadata> {
  const { ticket } = await load((await params).id, threadParams(await searchParams).sort);
  return {
    title: ticket.subject,
    description: clip(ticket.thread.question.body?.replace(/\s+/g, " ") ?? "", 160) || undefined,
    ...(!ticket.teamAnswered && { robots: { index: false } }),
  };
}

export default async function ForumTicketPage({ params, searchParams }: PageProps<"/community/[id]">) {
  const query = await searchParams;
  const { sort, openReply } = threadParams(query);
  const { user, ticket } = await load((await params).id, sort);
  const { id, mine, closed } = ticket;
  const finished = ticket.status === "solved" || ticket.status === "closed";
  if (user && mine) await markMineRead(getDb(), user.id, id);
  const [rating, agent] = await Promise.all([
    user && mine && finished ? myRating(getDb(), user.id, id) : null,
    // Whoever asked sees the asker's page, also when they are on the team.
    user && !mine ? getAgent(getDb(), user.email) : null,
  ]);
  const inInbox = agent ? await canOpen(getDb(), id, agent) : false;
  const path = `/community/${id}`;

  return (
    <section>
      {query.sent === "1" && user && mine && ticket.thread.count === 0 && !finished && <SentNotice email={user.email} isPublic />}
      <TicketHeader back={mine ? { href: "/tickets", label: "My tickets" } : { href: "/community", label: "Community" }} by={ticket.thread.question.name ?? ""} title={ticket.subject} status={<PublicStatusBadge status={ticket.status} mine={mine} />} createdAt={ticket.createdAt} topic={ticket.topic} />
      <ThreadView
        thread={ticket.thread}
        sort={sort}
        path={path}
        openReply={openReply}
        finished={finished}
        forum={{ signIn: user ? null : `/login?next=${encodeURIComponent(path)}`, closed }}
        reply={user && !agent && !closed ? { action: postReply, hidden: { id: String(id) }, files: mine, note: "Everyone can see your reply." } : null}
        notice={
          closed ? <p>This question is closed, so it takes no more replies. <Link href={HELP} className="underline">Contact us</Link> if you need it.</p>
          : mine && finished ? <p>{SOLVED_NOTE}</p>
          : inInbox ? <Link href={`/team/inbox/${id}`} className={buttonClass("secondary", false, "sm")}>Open in the team inbox</Link>
          : null
        }
        actions={
          mine && (
            <>
              {!finished && <MarkSolved id={id} />}
              <ActionForm inline size="md" action={makeMyTicketPrivate} submit="Make private" confirm="Make this question private? It leaves the community page, and only you and our team can see it. It cannot be made public again.">
                <input type="hidden" name="id" value={id} />
              </ActionForm>
            </>
          )
        }
      />
      {mine && finished && (ticket.thread.teamReplied || rating !== null) && <Rating id={id} rating={rating} />}
    </section>
  );
}
