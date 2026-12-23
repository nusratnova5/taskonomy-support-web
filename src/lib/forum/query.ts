/** What the forum list is showing, kept in the address so it can be reloaded or shared. */
import { readParams, type Params } from "@/lib/params";
import type { Visibility } from "@/lib/tickets/rules";
import { PUBLIC_STATUSES, type PublicStatus } from "./public";

export const FORUM_PAGE = 20;
export const FORUM_SORTS = ["activity", "newest"] as const;
export type ForumSort = (typeof FORUM_SORTS)[number];
export const FORUM_SORT_LABEL: Record<ForumSort, string> = { activity: "Latest activity", newest: "Newest" };

export type ForumQuery = { q: string; topicId?: number; status?: PublicStatus; sort: ForumSort; page: number };

export function parseForum(params: Params): ForumQuery {
  const { text, oneOf, number } = readParams(params);
  const topicId = number("topic");
  const status = oneOf(PUBLIC_STATUSES, "status");
  return {
    q: text("q").slice(0, 200),
    ...(topicId && { topicId }),
    ...(status && { status }),
    sort: oneOf(FORUM_SORTS, "sort") ?? "activity",
    page: Math.min(number("page") ?? 1, 100),
  };
}

export function forumHref({ q, topicId, status, sort, page }: Partial<ForumQuery>): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (topicId) params.set("topic", String(topicId));
  if (status) params.set("status", status);
  if (sort && sort !== "activity") params.set("sort", sort);
  if (page && page !== 1) params.set("page", String(page));
  return params.size ? `/community?${params}` : "/community";
}

/** The one page of a ticket. With a reply, that reply is opened: the server cannot see the part after "#". */
export function ticketHref(ticket: { id: number; visibility: Visibility }, replyId?: number): string {
  const path = `/${ticket.visibility === "public" ? "community" : "tickets"}/${ticket.id}`;
  return replyId ? `${path}?reply=${replyId}#reply-${replyId}` : path;
}
