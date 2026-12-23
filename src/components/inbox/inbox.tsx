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
    listInbox(db, query, agent),
    viewCounts(db, agent),
    listTags(db),
    team.listAgents(db),
    db.select({ id: topics.id, title: topics.title }).from(topics).orderBy(asc(topics.position)),
  ]);
  const now = new Date();
  const emails = agents.map((a) => a.email);

  // Each filter is a list of links: the address with that one setting changed.
  const choice = (name: string, label: string, key: keyof InboxQuery, options: [string, string][]): Choice => ({
    name,
    label,
    value: String(query[key] ?? ""),
    active: key === "sort" ? query.sort !== "queue" : query[key] !== undefined,
    items: options.map(([value, title]) => ({
      value,
      label: title,
      href: inboxHref({ ...query, page: 1, [key]: value === "" ? undefined : key === "topicId" || key === "tagId" ? Number(value) : value }, ticketId),
    })),
  });
  const choices = [
    choice("status", "Status", "status", [["", "Any status"], ...STATUSES.map((s): [string, string] => [s, TEAM_STATUS_LABEL[s]])]),
    choice("priority", "Priority", "priority", [["", "Any priority"], ...PRIORITIES.map((p): [string, string] => [p, PRIORITY_LABEL[p]])]),
    choice("topic", "Topic", "topicId", [["", "Any topic"], ...topicList.map((t): [string, string] => [String(t.id), t.title])]),
    choice("assignee", "Assignee", "assignee", [["", "Anyone"], ["none", "Unassigned"], ...emails.map((e): [string, string] => [e, e])]),
    choice("tag", "Tag", "tagId", [["", "Any tag"], ...tags.map((t): [string, string] => [String(t.id), t.name])]),
    choice("visibility", "Visibility", "visibility", [["", "Public and private"], ["public", "Public"], ["private", "Private"]]),
    choice("sort", "Sort", "sort", SORTS.map((s): [string, string] => [s, SORT_LABEL[s]])),
  ];
  const filtered = Boolean(query.q) || choices.some((c) => c.active);
  const keep = Object.fromEntries(new URL(inboxHref({ ...query, q: "", page: 1 }), "http://x").searchParams);
  if (query.view !== "open") keep.view = query.view;
  const rows = list.rows.map((row) => ({
    id: row.id,
    href: inboxHref(query, row.id),
    subject: row.subject,
    customer: row.name ?? row.email,
    status: row.status,
    priority: row.priority,
    assignee: row.assignee,
    isPublic: row.visibility === "public",
    tags: row.tags,
    age: age(row.updatedAt, now),
    current: row.id === ticketId,
    preview: row.preview,
  }));
  // Below the three-column width, an open ticket takes the screen.
  const behind = ticketId ? "max-lg:hidden" : "";

  return (
    <div className="flex flex-col lg:grid lg:h-[calc(100dvh-3rem)] lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
      <Shortcuts />
      <section aria-label={VIEW_LABEL[query.view]} className={`min-w-0 border-border bg-surface lg:overflow-y-auto lg:border-r ${behind}`}>
        <Views query={query} counts={counts} />
        <Filters
          action={ticketId ? `/team/inbox/${ticketId}` : "/team/inbox"}
          q={query.q}
          keep={keep}
          choices={choices}
          clear={filtered ? inboxHref({ view: query.view }, ticketId) : null}
        />
        <BulkList rows={rows} agents={emails} tags={tags} />
        {rows.length === 0 && (
          <p className="p-6 text-center text-sm text-muted-foreground">
            {filtered ? "Nothing matches. Clear the filters to see more." : "No tickets here."}
          </p>
        )}
        {list.more && (
          <p className="p-3 text-center text-sm">
            <Link href={inboxHref({ ...query, page: query.page + 1 }, ticketId)} scroll={false} className="rounded-control underline">Load more</Link>
          </p>
        )}
      </section>
      {ticketId ? (
        <TicketPane id={ticketId} query={query} who={agent} />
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
