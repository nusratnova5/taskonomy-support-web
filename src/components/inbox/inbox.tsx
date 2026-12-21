import { asc } from "drizzle-orm";
import Link from "next/link";
import { getDb } from "@/db/client";
import { listInbox, viewCounts } from "@/db/inbox";
import * as team from "@/db/agent-tickets";
import { topics } from "@/db/schema";
import { listTags } from "@/db/tags";
import { closeStale } from "@/db/tickets";
import { requireAgent } from "@/lib/auth/session";
import { age } from "@/lib/tickets/display";
import { inboxHref, parseInbox, SORT_LABEL, SORTS, VIEW_LABEL, type InboxQuery } from "@/lib/tickets/inbox";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, TEAM_STATUS_LABEL } from "@/lib/tickets/rules";
import { BulkList } from "./bulk-list";
import { Filters, type Choice } from "./filters";
import { Shortcuts } from "./shortcuts";
import { TicketPane } from "./ticket";
import { Views } from "./views";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>>; ticketId?: number };

/** Views, list and ticket side by side; one at a time on small screens. */
export async function Inbox({ searchParams, ticketId }: Props) {
  const agent = await requireAgent();
  const query = parseInbox(await searchParams);
  const db = getDb();
  await closeStale(db);
  const [list, counts, tags, agents, topicList] = await Promise.all([
    listInbox(db, query, agent.email),
    viewCounts(db, agent.email),
    listTags(db),
    team.listAgents(db),
    db.select({ id: topics.id, title: topics.title }).from(topics).orderBy(asc(topics.position)),
  ]);
  const now = new Date();
  const emails = agents.map((a) => a.email);

  const selects: Choice[] = [
    { name: "status", label: "Status", value: query.status ?? "", options: [["", "Any"], ...STATUSES.map((s): [string, string] => [s, TEAM_STATUS_LABEL[s]])] },
    { name: "priority", label: "Priority", value: query.priority ?? "", options: [["", "Any"], ...PRIORITIES.map((p): [string, string] => [p, PRIORITY_LABEL[p]])] },
    { name: "topic", label: "Topic", value: String(query.topicId ?? ""), options: [["", "Any"], ...topicList.map((t): [string, string] => [String(t.id), t.title])] },
    { name: "assignee", label: "Assignee", value: query.assignee ?? "", options: [["", "Anyone"], ["none", "Unassigned"], ...emails.map((e): [string, string] => [e, e])] },
    { name: "tag", label: "Tag", value: String(query.tagId ?? ""), options: [["", "Any"], ...tags.map((t): [string, string] => [String(t.id), t.name])] },
    { name: "sort", label: "Sort by", value: query.sort, options: SORTS.map((s): [string, string] => [s, SORT_LABEL[s]]) },
  ];
  const chip = (key: keyof InboxQuery, label: string | undefined) =>
    query[key] ? [{ label: label ?? String(query[key]), href: inboxHref({ ...query, [key]: undefined, page: 1 }, ticketId) }] : [];
  const chips = [
    ...chip("q", `“${query.q}”`),
    ...chip("status", query.status && TEAM_STATUS_LABEL[query.status]),
    ...chip("priority", query.priority && PRIORITY_LABEL[query.priority]),
    ...chip("topicId", topicList.find((t) => t.id === query.topicId)?.title),
    ...chip("assignee", query.assignee === "none" ? "Unassigned" : query.assignee),
    ...chip("tagId", tags.find((t) => t.id === query.tagId)?.name),
  ];
  const rows = list.rows.map((row) => ({
    id: row.id,
    href: inboxHref(query, row.id),
    subject: row.subject,
    customer: row.name ?? row.email,
    status: row.status,
    priority: row.priority,
    assignee: row.assignee,
    tags: row.tags,
    age: age(row.updatedAt, now),
    current: row.id === ticketId,
  }));
  // Below the three-column width, an open ticket takes the screen.
  const behind = ticketId ? "max-lg:hidden" : "";

  return (
    <div className="flex flex-col lg:grid lg:h-[calc(100dvh-3rem)] lg:grid-cols-[12rem_20rem_minmax(0,1fr)]">
      <Shortcuts />
      <div className={`border-border bg-surface max-lg:border-b lg:overflow-y-auto lg:border-r ${behind}`}>
        <Views query={query} counts={counts} />
      </div>
      <section aria-label={VIEW_LABEL[query.view]} className={`min-w-0 border-border lg:overflow-y-auto lg:border-r ${behind}`}>
        <Filters action={ticketId ? `/admin/tickets/${ticketId}` : "/admin"} view={query.view} q={query.q} selects={selects} chips={chips} />
        <BulkList rows={rows} agents={emails} tags={tags} />
        {rows.length === 0 && (
          <p className="p-6 text-center text-sm text-muted-foreground">
            {chips.length ? "Nothing matches. Remove a filter to see more." : "No tickets here."}
          </p>
        )}
        {list.more && (
          <p className="p-3 text-center text-sm">
            <Link href={inboxHref({ ...query, page: query.page + 1 }, ticketId)} scroll={false} className="rounded-control underline">Load more</Link>
          </p>
        )}
      </section>
      {ticketId ? (
        <TicketPane id={ticketId} query={query} me={agent.email} />
      ) : (
        <div className="hidden place-items-center p-6 text-center text-muted-foreground lg:grid">
          <p>
            Choose a ticket to read it here.
            <span className="mt-2 block text-xs">j and k move, r replies, n adds a note, / searches.</span>
          </p>
        </div>
      )}
    </div>
  );
}
