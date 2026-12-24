import { ArrowLeft, X } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { iconButton, overline } from "@/components/ui/styles";
import { makeTicketPrivate } from "@/app/team/actions";
import { ActionForm } from "@/components/action-form";
import { Conversation, ThreadScroll } from "@/components/conversation";
import { LocalTime } from "@/components/local-time";
import { Badge } from "@/components/ui/badge";
import * as team from "@/db/agent-tickets";
import { getDb } from "@/db/client";
import { isPublic as onForum } from "@/db/forum";
import { customerTickets, ticketActivity } from "@/db/inbox";
import type { Reach } from "@/db/scope";
import { listTags, tagsFor } from "@/db/tags";
import { listTopics } from "@/db/topics";
import { getSessionRole } from "@/lib/auth/session";
import { ticketUnread } from "@/db/unread";
import { describeActivity } from "@/lib/tickets/display";
import { inboxHref, type InboxQuery } from "@/lib/tickets/inbox";
import { PRIORITY_OPTIONS, STATUS_OPTIONS, TEAM_STATUS_LABEL } from "@/lib/tickets/rules";
import { FieldSelect, TagEditor, TicketColumns } from "./controls";
import { MarkRead } from "./mark-read";
import { ReplyBox } from "./reply-box";
import { ReplyTargetProvider } from "./reply-target";

const heading = `mb-2 ${overline}`;

/** The caller has checked that `me` is on the team. */
export async function TicketPane({ id, query, who }: { id: number; query: InboxQuery; who: Reach }) {
  const db = getDb();
  const me = who.email;
  const ownOnly = who.scope === "assigned";
  const ticket = await team.getTicket(db, id, who);
  if (!ticket) notFound();
  const [agents, saved, topicList, tagMap, allTags, others, activity, readable, unread] = await Promise.all([
    team.listAgents(db),
    team.listSavedReplies(db),
    listTopics(db),
    tagsFor(db, [id]),
    listTags(db),
    customerTickets(db, ticket.requesterEmail, id, who),
    ticketActivity(db, id),
    onForum(db, id),
    ticketUnread(db, id, who),
  ]);
  const people = [{ value: "", label: "Nobody" }, ...agents.map(({ email, name }) => ({ value: email, label: name }))];
  // Someone who left the team can still be on a ticket.
  if (ticket.assignee && !agents.some((a) => a.email === ticket.assignee)) people.push({ value: ticket.assignee, label: ticket.assignee.split("@")[0] });
  const nameOf = (email: string) => agents.find((agent) => agent.email === email)?.name ?? email.split("@")[0];

  const admin = (await getSessionRole()) === "admin";
  const isPublic = ticket.visibility === "public";

  const details = (
    <div className="space-y-4 p-3 text-sm">
      <section className="space-y-3">
        <FieldSelect ticketId={id} field="status" label="Status" value={ticket.status} options={STATUS_OPTIONS} />
        <FieldSelect ticketId={id} field="priority" label="Priority" value={ticket.priority} options={PRIORITY_OPTIONS} />
        <FieldSelect ticketId={id} field="topicId" label="Topic" value={String(ticket.topicId ?? "")} options={[{ value: "", label: "Not set" }, ...topicList.map((topic) => ({ value: String(topic.id), label: topic.title }))]} />
        <FieldSelect ticketId={id} field="assignee" label="Assignee" value={ticket.assignee ?? ""} options={people} me={me} ownOnly={ownOnly} />
      </section>
      {isPublic && (
        <section>
          <h3 className={heading}>Community</h3>
          <p>
            {readable ? <>Everyone can read this ticket. <Link href={`/community/${id}`} className="underline">See it in the community</Link></> : "Off the community page while this customer is blocked."}
          </p>
          <div className="-ml-4 mt-2">
            <ActionForm inline action={makeTicketPrivate} submit="Make private" confirm="Make this ticket private? It leaves the community page and cannot be made public again. Only the customer who asked and the team will see it.">
              <input type="hidden" name="id" value={id} />
            </ActionForm>
          </div>
        </section>
      )}
      <section>
        <h3 className={heading}>Tags</h3>
        <TagEditor ticketId={id} tags={tagMap.get(id) ?? []} all={allTags.map((t) => t.name)} />
      </section>
      <section>
        <h3 className={heading}>Customer</h3>
        <p className="font-medium break-words">{ticket.requesterName ?? "No name"}</p>
        <p className="break-all text-muted-foreground">{ticket.requesterEmail}</p>
        <p className="text-muted-foreground">{ticket.requesterId ? "Signed in" : "Used the contact form"}</p>
        {ticket.rating && (
          <p className="mt-2 break-words">Rated {ticket.rating} of 5{ticket.ratingComment ? `: ${ticket.ratingComment}` : ""}</p>
        )}
      </section>
      <section>
        <h3 className={heading}>Their other tickets</h3>
        {others.length === 0 && <p className="text-muted-foreground">None.</p>}
        <ul className="space-y-1">
          {others.map((other) => (
            <li key={other.id}>
              <Link href={inboxHref({ view: "all" }, other.id)} className="block truncate rounded-control underline">#{other.id} {other.subject}</Link>
              <span className="text-xs text-muted-foreground">{TEAM_STATUS_LABEL[other.status]}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className={heading}>Activity</h3>
        <ol className="space-y-2 text-xs">
          {activity.map((entry) => (
            <li key={entry.id} className="break-words">
              {nameOf(entry.actor)} {describeActivity(entry.action, nameOf)}
              <span className="block text-muted-foreground"><LocalTime iso={entry.createdAt.toISOString()} /></span>
            </li>
          ))}
          <li>
            Created
            <span className="block text-muted-foreground"><LocalTime iso={ticket.createdAt.toISOString()} /></span>
          </li>
        </ol>
      </section>
    </div>
  );

  const back = (
    <Link href={inboxHref(query)} aria-label="Back to tickets" data-tip="Back to tickets" data-tip-side="start" className={`${iconButton} lg:hidden`}>
      <ArrowLeft aria-hidden className="size-5" />
    </Link>
  );
  const close = (
    <Link href={inboxHref(query)} data-close aria-label="Close ticket" data-tip="Close ticket (Esc)" data-tip-side="end" scroll={false} className={`${iconButton} max-lg:hidden`}>
      <X aria-hidden className="size-4.5" />
    </Link>
  );
  const actions = {
    ticketId: id,
    status: ticket.status,
    priority: ticket.priority,
    assignee: ticket.assignee ?? "",
    me,
    ownOnly,
    people,
    canDelete: admin,
  };
  const thread = (
    <ThreadScroll>
      <h1 className="mb-1 text-lg font-bold tracking-tight break-words">{ticket.subject}</h1>
      <p className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {isPublic && <Badge tone="brand">Public</Badge>}
        #{ticket.id} · {TEAM_STATUS_LABEL[ticket.status]} · {ticket.requesterName ?? "No name"} · <a href={`mailto:${ticket.requesterEmail}`} className="underline">{ticket.requesterEmail}</a>
      </p>
      <Conversation messages={ticket.messages} isPublic={isPublic} />
    </ThreadScroll>
  );
  const composer = <ReplyBox key={ticket.id} ticketId={ticket.id} saved={saved} isPublic={isPublic} email={ticket.requesterEmail} />;

  // Keyed, so nothing typed for one ticket carries to another.
  return (
    <ReplyTargetProvider key={id}>
      {unread && <MarkRead id={id} upTo={ticket.messages.at(-1)!.id} />}
      <TicketColumns back={back} close={close} actions={actions} thread={thread} composer={composer} details={details} />
    </ReplyTargetProvider>
  );
}
