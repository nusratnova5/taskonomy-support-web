import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { when } from "@/components/conversation";
import { field } from "@/components/form-styles";
import * as team from "@/db/agent-tickets";
import { getDb } from "@/db/client";
import { topics } from "@/db/schema";
import { closeStale } from "@/db/tickets";
import { requireAgent } from "@/lib/auth/session";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, TEAM_STATUS_LABEL, type Priority, type Status } from "@/lib/tickets/rules";

export const metadata: Metadata = { title: "Team area", robots: { index: false } };

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Queue searchParams={searchParams} />
    </Suspense>
  );
}

const oneOf = <T extends string>(list: readonly T[], value: unknown) => list.find((item) => item === value);

async function Queue({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const agent = await requireAgent();
  const query = await searchParams;
  const text = (name: string) => (typeof query[name] === "string" ? (query[name] as string) : "");
  // Open tickets unless something else was chosen; "all" shows every status.
  const status = text("status") === "all" ? undefined : (oneOf<Status>(STATUSES, text("status")) ?? "open");
  const filter = {
    status,
    priority: oneOf<Priority>(PRIORITIES, text("priority")),
    topicId: /^\d{1,9}$/.test(text("topic")) ? Number(text("topic")) : undefined,
    plan: text("plan") || undefined,
    assignee: text("assignee") || undefined,
  };
  const db = getDb();
  await closeStale(db);
  const [list, topicList, plans, agentList] = await Promise.all([
    team.queue(db, filter),
    db.select({ id: topics.id, title: topics.title }).from(topics).orderBy(asc(topics.position)),
    team.listPlans(db),
    team.listAgents(db),
  ]);
  const select = (name: string, label: string, value: string, options: [string, string][]) => (
    <label className="block text-sm">
      {label}
      <select name={name} defaultValue={value} className={field}>
        {options.map(([option, title]) => <option key={option} value={option}>{title}</option>)}
      </select>
    </label>
  );
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Tickets</h1>
        <p className="flex flex-wrap gap-4 text-sm">
          <Link href="/admin/content" className="underline">Content</Link>
          <Link href="/admin/changelog" className="underline">Changelog</Link>
          <Link href="/admin/status" className="underline">Status</Link>
          <Link href="/admin/replies" className="underline">Saved replies</Link>
          <Link href="/admin/reports" className="underline">Reports</Link>
          {agent.role === "admin" && <Link href="/admin/settings" className="underline">Team</Link>}
        </p>
      </div>
      <p className="text-sm text-muted-foreground">Signed in as {agent.email} ({agent.role}).</p>
      <form key={JSON.stringify(query)} className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {select("status", "Status", status ?? "all", [["all", "All"], ...STATUSES.map((s): [string, string] => [s, TEAM_STATUS_LABEL[s]])])}
        {select("priority", "Priority", text("priority"), [["", "Any"], ...PRIORITIES.map((p): [string, string] => [p, PRIORITY_LABEL[p]])])}
        {select("topic", "Topic", text("topic"), [["", "Any"], ...topicList.map((t): [string, string] => [String(t.id), t.title])])}
        {select("plan", "Plan", text("plan"), [["", "Any"], ...plans.map((p): [string, string] => [p, p])])}
        {select("assignee", "Agent", text("assignee"), [["", "Anyone"], ["none", "Unassigned"], ...agentList.map((a): [string, string] => [a.email, a.email])])}
        <button type="submit" className="self-end rounded-md border border-border px-4 py-2">Filter</button>
      </form>
      {list.length === 0 && <p className="mt-6 text-muted-foreground">No tickets match.</p>}
      {list.length > team.QUEUE_SIZE && (
        <p className="mt-4">Showing the first {team.QUEUE_SIZE}. Use the filters to see the rest.</p>
      )}
      <ul className="mt-4 divide-y divide-border">
        {list.slice(0, team.QUEUE_SIZE).map((ticket) => (
          <li key={ticket.id} className="py-3">
            <Link href={`/admin/tickets/${ticket.id}`} className="underline break-words">#{ticket.id} {ticket.subject}</Link>
            {ticket.priority === "urgent" && <span className="ml-2 text-sm font-medium text-danger">Urgent</span>}
            <p className="text-sm text-muted-foreground break-words">
              {[TEAM_STATUS_LABEL[ticket.status], ticket.email, ticket.topic, ticket.plan, ticket.assignee ?? "Unassigned", when(ticket.updatedAt)].filter(Boolean).join(" · ")}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
