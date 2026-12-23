import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ActionForm } from "@/components/action-form";
import { TicketHeader } from "@/components/forum/header";
import { PublicStatusBadge } from "@/components/forum/status";
import { ThreadView, threadParams } from "@/components/forum/thread";
import { Rating } from "@/components/tickets/rating";
import { buttonClass } from "@/components/ui/button";
import { sectionGap } from "@/components/ui/styles";
import { canOpen } from "@/db/agent-tickets";
import { getAgent } from "@/db/agents";
import { getDb } from "@/db/client";
import { getForumTicket } from "@/db/forum";
import type { ThreadSort } from "@/db/thread";
import { myRating } from "@/db/tickets";
import { getSessionUser } from "@/lib/auth/session";
import { rowId } from "@/lib/form";
import { clip } from "@/lib/text";
import { makeMyTicketPrivate, markSolved, postReply } from "../actions";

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
  const { sort, openReply } = threadParams(await searchParams);
  const { user, ticket } = await load((await params).id, sort);
  const { id, mine, closed } = ticket;
  const finished = ticket.status === "solved" || ticket.status === "closed";
  const [rating, agent] = await Promise.all([
    user && mine && finished ? myRating(getDb(), user.id, id) : null,
    // Whoever asked sees the asker's page, also when they are on the team.
    user && !mine ? getAgent(getDb(), user.email) : null,
  ]);
  const inInbox = agent && user ? await canOpen(getDb(), id, { email: user.email, scope: agent.scope }) : false;
  const path = `/community/${id}`;

  return (
    <section>
      <TicketHeader back={mine ? { href: "/tickets", label: "My tickets" } : { href: "/community", label: "Community" }} by={ticket.thread.question.name ?? ""} title={ticket.subject} status={<PublicStatusBadge status={ticket.status} />} createdAt={ticket.createdAt} topic={ticket.topic} />
      <ThreadView
        thread={ticket.thread}
        sort={sort}
        path={path}
        openReply={openReply}
        forum={{ signIn: user ? null : `/login?next=${encodeURIComponent(path)}`, closed }}
        reply={user && !agent && !closed ? { action: postReply, hidden: { id: String(id) }, files: mine, note: "Everyone can see your reply." } : null}
        notice={
          closed ? <p>This ticket is closed, so it takes no more replies. <Link href="/tickets/new" className="underline">Open a new one</Link> if you need help.</p>
          : inInbox ? <Link href={`/team/inbox/${id}`} className={buttonClass("secondary", false, "sm")}>Open in the team inbox</Link>
          : null
        }
      />
      {mine && (
        <div className={`${sectionGap} border-t border-border pt-6`}>
          {/* Moved left over the gaps that each form keeps for its messages. */}
          <div className="-ml-4 flex flex-wrap items-start gap-1">
            {!finished && (
              <ActionForm inline action={markSolved} submit="Mark as solved">
                <input type="hidden" name="id" value={id} />
              </ActionForm>
            )}
            <ActionForm inline action={makeMyTicketPrivate} submit="Make private" confirm="Make this ticket private? It leaves the community page and cannot be made public again.">
              <input type="hidden" name="id" value={id} />
            </ActionForm>
          </div>
        </div>
      )}
      {mine && finished && <Rating id={id} rating={rating} />}
    </section>
  );
}
