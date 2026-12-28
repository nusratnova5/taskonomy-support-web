import Link from "next/link";
import { getDb } from "@/db/client";
import { listInbox, viewCounts } from "@/db/inbox";
import * as team from "@/db/agent-tickets";
import { listTags } from "@/db/tags";
import { closeStale } from "@/db/tickets";
import { listTopics } from "@/db/topics";
import { requireAgent } from "@/lib/auth/session";
import { age } from "@/lib/tickets/display";
import type { Params } from "@/lib/params";
import { emptyInbox, filterGroups, inboxHref, parseInbox, type FilterName, SORT_LABEL, SORTS, VIEW_LABEL, type InboxQuery } from "@/lib/tickets/inbox";
import type { Option } from "@/components/ui/select";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/lib/tickets/rules";
import { BulkList } from "./bulk-list";
import { Filters, type Choice } from "./filters";
import { InboxPageLock } from "./page-lock";
import { Shortcuts } from "./shortcuts";
import { TicketPane } from "./ticket";
import { Views } from "./views";

type Props = { searchParams: Promise<Params>; ticketId?: number };

/** Views, list and ticket side by side; one at a time on small screens. */
export async function Inbox({ searchParams, ticketId }: Props) {
  const agent = await requireAgent();
  const query = parseInbox(await searchParams);
  const db = getDb();
  await closeStale(db);
  const [list, counts, tags, agents, topicList] = await Promise.all([
    listInbox(db, query, agent, ticketId),
    viewCounts(db, agent),
    listTags(db),
    team.listAgents(db),
    listTopics(db),
  ]);
  const now = new Date();
  const people = agents.map(({ email, name }) => ({ value: email, label: name }));
  const nameOf = new Map(agents.map(({ email, name }) => [email, name]));

  // Each filter is a list of links: the address with that one setting changed.
  const choice = (name: string, label: string, key: keyof InboxQuery, options: Option[]): Choice => ({
    name,
    label,
    value: String(query[key] ?? ""),
    active: key === "sort" ? query.sort !== "activity" : query[key] !== undefined,
    items: options.map(({ value, label }) => ({
      value,
      label,
      href: inboxHref({ ...query, page: 1, [key]: value === "" ? undefined : key === "topicId" || key === "tagId" ? Number(value) : value }, ticketId),
    })),
  });
  const choices: Record<FilterName, Choice> = {
    status: choice("status", "Status", "status", [{ value: "", label: "Any status" }, ...STATUS_OPTIONS]),
    priority: choice("priority", "Priority", "priority", [{ value: "", label: "Any priority" }, ...PRIORITY_OPTIONS]),
    topic: choice("topic", "Topic", "topicId", [{ value: "", label: "Any topic" }, ...topicList.map((t) => ({ value: String(t.id), label: t.title }))]),
    assignee: choice("assignee", "Assignee", "assignee", [{ value: "", label: "Anyone" }, { value: "none", label: "Unassigned" }, ...people]),
    tag: choice("tag", "Tag", "tagId", [{ value: "", label: "Any tag" }, ...tags.map((t) => ({ value: String(t.id), label: t.name }))]),
    visibility: choice("visibility", "Visibility", "visibility", [{ value: "", label: "Public and private" }, { value: "public", label: "Public" }, { value: "private", label: "Private" }]),
    sort: choice("sort", "Sort", "sort", SORTS.map((sort) => ({ value: sort, label: SORT_LABEL[sort] }))),
  };
  const { main, more, used } = filterGroups(query);
  const filtered = Boolean(query.q) || Object.values(choices).some((c) => c.active);
  const keep = Object.fromEntries(new URL(inboxHref({ ...query, q: "", page: 1 }), "http://x").searchParams);
  const rows = list.rows.map((row) => ({
    id: row.id,
    href: inboxHref(query, row.id),
    subject: row.subject,
    customer: row.name ?? row.email,
    status: row.status,
    priority: row.priority,
    assignee: row.assignee && (nameOf.get(row.assignee) ?? row.assignee.split("@")[0]),
    isPublic: row.visibility === "public",
    tags: row.tags,
    age: age(row.updatedAt, now),
    current: row.id === ticketId,
    preview: row.preview,
    unread: row.unread,
  }));
  // Below the three-column width, an open ticket takes the screen.
  const behind = ticketId ? "max-lg:hidden" : "";

  return (
    <div data-inbox-shell className="flex flex-col lg:grid lg:h-[calc(100dvh-3rem)] lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
      <InboxPageLock />
      <Shortcuts />
      {/* An open ticket brings its own heading. */}
      {!ticketId && <h1 className="sr-only">Team inbox</h1>}
      <section aria-label={VIEW_LABEL[query.view]} className={`min-w-0 border-border bg-surface lg:overflow-y-auto lg:border-r ${behind}`}>
        <Views query={query} counts={counts} />
        <Filters
          action={ticketId ? `/team/inbox/${ticketId}` : "/team/inbox"}
          q={query.q}
          keep={keep}
          main={main.map((name) => choices[name])}
          more={more.map((name) => choices[name])}
          used={used}
          clear={filtered ? inboxHref({ view: query.view }, ticketId) : null}
        />
        <BulkList rows={rows} people={people} tags={tags} me={agent.email} ownOnly={agent.scope === "assigned"} />
        {rows.length === 0 && (
          <p className="p-6 text-center text-sm text-muted-foreground">
            {emptyInbox(filtered, agent.scope, query.view)}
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
          {rows.length > 0 && <p>Choose a ticket to read it here.</p>}
        </div>
      )}
    </div>
  );
}
