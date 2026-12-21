import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Conversation } from "@/components/conversation";
import { field } from "@/components/form-styles";
import * as team from "@/db/agent-tickets";
import { getDb } from "@/db/client";
import { closeStale } from "@/db/tickets";
import { requireAgent } from "@/lib/auth/session";
import { rowId } from "@/lib/form";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, TEAM_STATUS_LABEL } from "@/lib/tickets/rules";
import { changeTicket } from "../../actions";
import { AgentReply } from "./reply";

export const metadata: Metadata = { title: "Ticket (team)", robots: { index: false } };

export default function TeamTicketPage({ params }: PageProps<"/admin/tickets/[id]">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Ticket params={params} />
    </Suspense>
  );
}

async function Ticket({ params }: Pick<PageProps<"/admin/tickets/[id]">, "params">) {
  await requireAgent();
  const id = rowId.safeParse((await params).id);
  if (!id.success) notFound();
  const db = getDb();
  await closeStale(db);
  const [ticket, agents, saved] = await Promise.all([team.getTicket(db, id.data), team.listAgents(db), team.listSavedReplies(db)]);
  if (!ticket) notFound();
  const facts = [
    ["From", `${ticket.requesterName ?? ""} <${ticket.requesterEmail}>`],
    ["Signed in", ticket.requesterId ? "Yes" : "No, used the contact form"],
    ["Workspace", ticket.workspaceName ?? "Not known"],
    ["Plan", ticket.workspacePlan ?? "Not known"],
    ["Role", ticket.workspaceRole ?? "Not known"],
    ...(ticket.rating ? [["Rating", `${ticket.rating} of 5${ticket.ratingComment ? `: ${ticket.ratingComment}` : ""}`]] : []),
  ];
  return (
    <section className="mx-auto max-w-2xl">
      <Link href="/admin" className="text-sm underline">All tickets</Link>
      <h1 className="mt-2 text-[1.875rem] leading-tight font-bold tracking-tight break-words">#{ticket.id} {ticket.subject}</h1>
      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 text-sm">
        {facts.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="my-6 rounded-panel border border-border p-4">
        {/* Keyed by the saved values, so the fields always show what is stored. */}
        <ActionForm action={changeTicket} submit="Update" fieldsKey={`${ticket.status}-${ticket.priority}-${ticket.assignee}`}>
          <input type="hidden" name="seenStatus" value={ticket.status} />
          <input type="hidden" name="seenPriority" value={ticket.priority} />
          <input type="hidden" name="seenAssignee" value={ticket.assignee ?? ""} />
          <input type="hidden" name="id" value={ticket.id} />
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm">
              Status
              <select name="status" defaultValue={ticket.status} className={field}>
                {STATUSES.map((s) => <option key={s} value={s}>{TEAM_STATUS_LABEL[s]}</option>)}
              </select>
            </label>
            <label className="block text-sm">
              Priority
              <select name="priority" defaultValue={ticket.priority} className={field}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
              </select>
            </label>
            <label className="block text-sm">
              Assigned to
              <select name="assignee" defaultValue={ticket.assignee ?? ""} className={field}>
                <option value="">Nobody</option>
                {agents.map((a) => <option key={a.email} value={a.email}>{a.email}</option>)}
              </select>
            </label>
          </div>
        </ActionForm>
      </div>
      <Conversation messages={ticket.messages} />
      <div className="mt-6">
        <AgentReply key={ticket.id} ticketId={ticket.id} saved={saved} />
      </div>
    </section>
  );
}
