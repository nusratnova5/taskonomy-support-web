/** What the team inbox is showing, kept in the address so it can be reloaded or shared. */
import { PRIORITIES, STATUSES, VISIBILITIES, type Priority, type Status, type Visibility } from "./rules";

export const VIEWS = ["open", "mine", "unassigned", "waiting", "solved", "closed", "all"] as const;
export const SORTS = ["queue", "activity", "newest"] as const;
export type View = (typeof VIEWS)[number];
export type Sort = (typeof SORTS)[number];
export const PAGE_SIZE = 50;

export const VIEW_LABEL: Record<View, string> = {
  open: "Open",
  mine: "Mine",
  unassigned: "Unassigned",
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

type Params = Record<string, string | string[] | undefined>;

export function parseInbox(params: Params): InboxQuery {
  const text = (name: string) => (typeof params[name] === "string" ? (params[name] as string).replaceAll("\0", "").trim() : "");
  const oneOf = <T extends string>(list: readonly T[], name: string) => list.find((item) => item === text(name));
  const number = (name: string) => (/^[1-9]\d{0,8}$/.test(text(name)) ? Number(text(name)) : undefined);
  const query: InboxQuery = {
    view: oneOf(VIEWS, "view") ?? "open",
    q: text("q").slice(0, 200),
    status: oneOf(STATUSES, "status"),
    priority: oneOf(PRIORITIES, "priority"),
    topicId: number("topic"),
    assignee: text("assignee") || undefined,
    tagId: number("tag"),
    visibility: oneOf(VISIBILITIES, "visibility"),
    sort: oneOf(SORTS, "sort") ?? "queue",
    page: Math.min(number("page") ?? 1, 100),
  };
  // Unset filters are left out altogether.
  return Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined)) as InboxQuery;
}

const DEFAULTS: Record<string, unknown> = { view: "open", q: "", sort: "queue", page: 1 };
const NAMES: Record<string, string> = { topicId: "topic", tagId: "tag" };

export function inboxHref(query: Partial<InboxQuery>, ticketId?: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "" && value !== DEFAULTS[key]) params.set(NAMES[key] ?? key, String(value));
  }
  const path = ticketId ? `/team/inbox/${ticketId}` : "/team/inbox";
  return params.size ? `${path}?${params}` : path;
}
