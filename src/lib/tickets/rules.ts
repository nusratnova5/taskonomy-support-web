import { readParams, type Params } from "@/lib/params";

export const STATUSES = ["open", "waiting", "solved", "closed"] as const;
export const PRIORITIES = ["low", "normal", "urgent"] as const;
/** Who can read a ticket: the customer and the team, or everyone. */
export const VISIBILITIES = ["private", "public"] as const;
export type Visibility = (typeof VISIBILITIES)[number];
export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];

export const STATUS_LABEL: Record<Status, string> = { open: "Waiting for our team", waiting: "Answered", solved: "Solved", closed: "Closed" };
/** The same states as the team reads them. */
export const TEAM_STATUS_LABEL: Record<Status, string> = { ...STATUS_LABEL, open: "Open", waiting: "Waiting for customer" };
export const PRIORITY_LABEL: Record<Priority, string> = { low: "Low", normal: "Normal", urgent: "Urgent" };

export const STATUS_OPTIONS = STATUSES.map((status) => ({ value: status, label: TEAM_STATUS_LABEL[status] }));
export const PRIORITY_OPTIONS = PRIORITIES.map((priority) => ({ value: priority, label: PRIORITY_LABEL[priority] }));

export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const TOO_MANY_FILES = `Attach up to ${MAX_FILES} files.`;
export const FILE_TOO_BIG = "Files can be up to 10 MB.";
export const CLOSE_AFTER_DAYS = 7;
/** What the person who asked is told once it is marked as solved. */
export const SOLVED_NOTE = `This is marked as solved. Not fixed after all? Reply within ${CLOSE_AFTER_DAYS} days and we will look again.`;
export const GUEST_LINK_DAYS = 30;

/** Asked before someone who sees only their own tickets hands some over: they cannot open them after that. */
export function handOverQuestion(count: number, to: string | null): string {
  const [what, them] = count === 1 ? ["this ticket", "it"] : [`these ${count} tickets`, "them"];
  const ask = to ? `Give ${what} to ${to}?` : `Leave ${what} with nobody?`;
  return `${ask} You only see tickets assigned to you, so you cannot open ${them} again unless someone assigns ${them} back to you.`;
}

/** Null means no reply is allowed. */
export function statusAfterReply(status: Status, who: "customer" | "agent"): Status | null {
  if (status === "closed") return null;
  return who === "agent" ? "waiting" : "open";
}

/** What the form for a new ticket starts on, from its address. The saved choice is still checked on its own. */
export const startVisibility = (params: Params): Visibility => readParams(params).oneOf(VISIBILITIES, "visibility") ?? "private";
