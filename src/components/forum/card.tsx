import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import type { ForumRow } from "@/db/forum";
import { ago } from "@/lib/tickets/display";
import { PublicStatusBadge } from "./status";

/** One ticket in the forum list. The whole card opens it. */
export function ForumCard({ row, now }: { row: ForumRow; now: Date }) {
  const activity = [
    row.answered && `${row.answered.name} answered ${ago(row.answered.at, now)}`,
    row.replied && `${row.replied.name} replied ${ago(row.replied.at, now)}`,
  ].filter(Boolean);
  return (
    <Link href={`/forum/${row.id}`} className="flex gap-3 rounded-panel border border-border bg-surface p-4 transition-colors duration-[120ms] hover:border-input hover:bg-tint sm:gap-4 sm:p-5">
      <Avatar name={row.askedBy} className="size-10 text-sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          <h2 className="min-w-0 flex-1 text-heading font-semibold break-words">{row.subject}</h2>
          <PublicStatusBadge status={row.status} />
        </div>
        <p className="mt-1 text-sm break-words text-muted-foreground">
          {activity.length ? activity.join(" · ") : `Asked by ${row.askedBy} ${ago(row.createdAt, now)} · No replies yet`}
        </p>
        {row.topic && <p className="mt-1 text-xs text-muted-foreground">{row.topic}</p>}
      </div>
    </Link>
  );
}
