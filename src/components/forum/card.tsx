import { Check } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import type { ForumRow } from "@/db/forum";
import { activityLine } from "@/lib/forum/activity";
import { PUBLIC_STATUS_LABEL } from "@/lib/forum/public";

const done = (row: ForumRow) => row.status === "answered" || row.status === "solved";

function Status({ row, className = "" }: { row: ForumRow; className?: string }) {
  return (
    <span className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap ${className} ${done(row) ? "bg-tint text-brand" : "bg-muted text-muted-foreground"}`}>
      {done(row) && <Check aria-hidden className="size-4" />}
      {PUBLIC_STATUS_LABEL[row.status]}
    </span>
  );
}

/**
 * Public questions as plain rows. The whole row opens the question.
 * `rich` adds what helps a reader choose: how it begins, its topic and how many replies it has.
 */
export function ForumList({ rows, now, heading: Heading = "h2", rich = false }: { rows: ForumRow[]; now: Date; heading?: "h2" | "h3"; rich?: boolean }) {
  return (
    <ul className="divide-y divide-border">
      {rows.map((row) => (
        <li key={row.id}>
          <Link
            href={`/community/${row.id}`}
            className={`group flex items-start gap-4 rounded-control py-4 sm:items-center ${rich ? "sm:-mx-4 sm:px-4 sm:py-5 sm:transition-colors sm:duration-[120ms] sm:hover:bg-tint/60" : ""}`}
          >
            <Avatar name={row.askedBy} className="size-9 text-sm" />
            <div className="min-w-0 flex-1">
              <Heading className="font-semibold break-words transition-colors duration-[120ms] group-hover:text-brand">{row.subject}</Heading>
              {rich && row.snippet && <p className="mt-1 line-clamp-2 break-words text-muted-foreground">{row.snippet}</p>}
              <p className="mt-1.5 text-sm break-words text-muted-foreground">
                {rich
                  ? [row.topic, `${row.replyCount} ${row.replyCount === 1 ? "reply" : "replies"}`, activityLine({ ...row, topic: null }, now)].filter(Boolean).join(" · ")
                  : activityLine(row, now)}
              </p>
              {rich && (
                <div className="mt-2 sm:hidden">
                  <Status row={row} className="w-fit" />
                </div>
              )}
            </div>
            <Status row={row} className={rich ? "max-sm:hidden" : ""} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
