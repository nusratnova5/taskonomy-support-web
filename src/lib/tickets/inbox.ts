/** What the team inbox is showing, kept in the address so it can be reloaded or shared. */
import type { Scope } from "@/db/scope";
import { readParams, type Params } from "@/lib/params";
import { PRIORITIES, STATUSES, VISIBILITIES, type Priority, type Status, type Visibility } from "./rules";

export const VIEWS = ["open", "unread", "mine", "unassigned", "waiting", "solved", "closed", "all"] as const;
export const SORTS = ["queue", "activity", "newest"] as const;
export type View = (typeof VIEWS)[number];
export type Sort = (typeof SORTS)[number];
export const PAGE_SIZE = 50;

export const VIEW_LABEL: Record<View, string> = {
  open: "Needs a reply",
  unread: "Unread",
  mine: "Mine",
  unassigned: "No owner yet",
  waiting: "Waiting for customer",
  solved: "Solved",
  closed: "Closed",
  all: "All tickets",
};
export const SORT_LABEL: Record<Sort, string> = { queue: "Priority, then oldest", activity: "Latest activity", newest: "Newest" };

export type InboxQuery = {
  view: View;
  q: string;
  status?: Status;
  priority?: Priority;
  topicId?: number;
  assignee?: string;
  tagId?: number;
  visibility?: Visibility;
  sort: Sort;
  page: number;
};

export function parseInbox(params: Params): InboxQuery {
  const { text, oneOf, number } = readParams(params);
  const query: InboxQuery = {
    view: oneOf(VIEWS, "view") ?? "open",
    q: text("q").slice(0, 200),
    status: oneOf(STATUSES, "status"),
    priority: oneOf(PRIORITIES, "priority"),
    topicId: number("topic"),
    assignee: text("assignee") || undefined,
    tagId: number("tag"),
    visibility: oneOf(VISIBILITIES, "visibility"),
    sort: oneOf(SORTS, "sort") ?? "activity",
    page: Math.min(number("page") ?? 1, 100),
  };
  // Unset filters are left out altogether.
  return Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined)) as InboxQuery;
}

const DEFAULTS: Record<string, unknown> = { view: "open", q: "", sort: "activity", page: 1 };
const NAMES: Record<string, string> = { topicId: "topic", tagId: "tag" };

export function inboxHref(query: Partial<InboxQuery>, ticketId?: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "" && value !== DEFAULTS[key]) params.set(NAMES[key] ?? key, String(value));
  }
  const path = ticketId ? `/team/inbox/${ticketId}` : "/team/inbox";
  return params.size ? `${path}?${params}` : path;
}

export type FilterName = "status" | "priority" | "topic" | "assignee" | "tag" | "visibility" | "sort";
const MORE = { topic: "topicId", tag: "tagId", visibility: "visibility" } as const;

/**
 * Which filters stand in the list's header and which are one click away, with how many of those are in use.
 * The view menu already chooses a status, so that filter only shows when an old link has set it.
 */
export function filterGroups(query: InboxQuery): { main: FilterName[]; more: FilterName[]; used: number } {
  const main: FilterName[] = ["priority", "assignee", "sort"];
  return {
    main: query.status ? ["status", ...main] : main,
    more: Object.keys(MORE) as FilterName[],
    used: Object.values(MORE).filter((key) => query[key] !== undefined).length,
  };
}

/** Said in place of an empty list. */
export function emptyInbox(filtered: boolean, scope: Scope, view: View = "open"): string {
  if (filtered) return "Nothing matches. Clear the filters to see more.";
  if (view === "unread") return "You have read everything.";
  return scope === "assigned" ? "No tickets here. You only see tickets assigned to you, so new ones appear once someone assigns them to you." : "No tickets here.";
}
