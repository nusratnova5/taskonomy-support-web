import { Check } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import type { ForumRow } from "@/db/forum";
import { activityLine } from "@/lib/forum/activity";
import { PUBLIC_STATUS_LABEL } from "@/lib/forum/public";

/** Public questions as plain rows. The whole row opens the question. */
export function ForumList({ rows, now, heading: Heading = "h2" }: { rows: ForumRow[]; now: Date; heading?: "h2" | "h3" }) {
  return (
    <ul className="divide-y divide-border">
      {rows.map((row) => (
        <li key={row.id}>
          <Link href={`/community/${row.id}`} className="group flex items-start gap-3.5 rounded-control py-4 sm:items-center">
            <Avatar name={row.askedBy} className="size-9 text-xs" />
            <div className="min-w-0 flex-1">
              <Heading className="font-semibold break-words transition-colors duration-[120ms] group-hover:text-brand">{row.subject}</Heading>
              <p className="mt-0.5 text-sm break-words text-muted-foreground">{activityLine(row, now)}</p>
            </div>
            <span className="flex shrink-0 items-center gap-1.5 pt-0.5 text-sm text-muted-foreground sm:pt-0">
              {(row.status === "answered" || row.status === "solved") && <Check aria-hidden className="size-4 text-brand" />}
              {PUBLIC_STATUS_LABEL[row.status]}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
