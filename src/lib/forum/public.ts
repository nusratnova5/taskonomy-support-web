/** What the public may be told about a ticket and the people on it. */
import { DAY } from "@/lib/dates";
import { CLOSE_AFTER_DAYS, STATUS_LABEL, type Status } from "@/lib/tickets/rules";

export const PUBLIC_STATUSES = ["open", "answered", "solved", "closed"] as const;
export type PublicStatus = (typeof PUBLIC_STATUSES)[number];
export const PUBLIC_STATUS_LABEL: Record<PublicStatus, string> = { open: "No answer yet", answered: "Answered", solved: "Solved", closed: "Closed" };
/** For the person who asked: the same words in My tickets and on the ticket itself. */
export const askerLabel = (status: PublicStatus) => (status === "open" ? STATUS_LABEL.open : PUBLIC_STATUS_LABEL[status]);

type Progress = { status: Status; solvedAt: Date | null };
export type Author = "customer" | "member" | "agent";

const STAND_IN: Record<Author, string> = { customer: "Taskonomy user", member: "Taskonomy user", agent: "Taskonomy team" };

/**
 * "Mavi Rahman" becomes "Mavi R.". Some saved names are email addresses, because that is what
 * was stored for people without a name, so anything like one is replaced altogether.
 */
export function publicName(name: string | null, kind: Author): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!words.length || /[@＠﹫]/.test(name!)) return STAND_IN[kind];
  // People choose their own name, so a customer who takes ours is not shown with it.
  const plain = words.join(" ").normalize("NFKC").replace(/\p{Cf}/gu, "").toLowerCase();
  if (kind !== "agent" && plain.startsWith("taskonomy")) return STAND_IN[kind];
  if (plain === STAND_IN[kind].toLowerCase()) return STAND_IN[kind];
  if (words.length === 1) return words[0];
  // By code point, so a letter outside the basic range is not cut in half.
  return `${words[0]} ${[...words.at(-1)!][0].toUpperCase()}.`;
}

export function publicStatus({ status, solvedAt }: Progress): PublicStatus {
  if (status === "waiting") return "answered";
  if (status === "closed") return solvedAt ? "solved" : "closed";
  return status;
}

/** Solved tickets are closed by a daily job; this gives the same answer before it has run. */
export function repliesClosed({ status, solvedAt }: Progress, now: Date): boolean {
  if (status === "closed") return true;
  return status === "solved" && solvedAt !== null && solvedAt.getTime() < now.getTime() - CLOSE_AFTER_DAYS * DAY;
}
