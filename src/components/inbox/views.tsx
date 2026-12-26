import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { Menu } from "@/components/ui/menu";
import { chip } from "@/components/ui/styles";
import { inboxHref, VIEW_LABEL, VIEWS, type InboxQuery, type View } from "@/lib/tickets/inbox";

/** The list's title, which opens the other views, and a shortcut to what this person has not read. */
export function Views({ query, counts }: { query: InboxQuery; counts: Record<View, number> }) {
  const unread = query.view === "unread";
  return (
    <div className="relative flex items-center justify-between gap-2 px-3 pt-3">
      <Menu
        label={`View: ${VIEW_LABEL[query.view]}, ${counts[query.view]} ${counts[query.view] === 1 ? "ticket" : "tickets"}`}
        value={query.view}
        // A view starts clean: keeping filters would make its count look wrong.
        items={VIEWS.map((view) => ({ value: view, label: `${VIEW_LABEL[view]}  ·  ${counts[view]}`, href: inboxHref({ view, sort: query.sort }) }))}
        className="flex w-fit items-center gap-2 rounded-control"
        trigger={
          <>
            <span className="text-xl font-bold tracking-tight">{VIEW_LABEL[query.view]}</span>
            {" "}
            <span className="text-sm text-muted-foreground tabular-nums">{counts[query.view]}</span>
            <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
          </>
        }
      />
      <Link
        href={inboxHref({ view: unread ? "open" : "unread", sort: query.sort })}
        aria-label={unread ? "Show open tickets" : `Unread ${counts.unread}`}
        className={`${chip(unread || counts.unread > 0)} shrink-0`}
      >
        {unread ? "Show open" : "Unread"}
        {!unread && counts.unread > 0 && " "}
        {!unread && counts.unread > 0 && <span className="font-bold tabular-nums">{counts.unread}</span>}
      </Link>
    </div>
  );
}
