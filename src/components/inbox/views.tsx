import Link from "next/link";
import { inboxHref, VIEW_LABEL, VIEWS, type InboxQuery, type View } from "@/lib/tickets/inbox";

export function Views({ query, counts }: { query: InboxQuery; counts: Record<View, number> }) {
  return (
    <nav aria-label="Views" className="flex gap-0.5 overflow-x-auto p-1.5 text-[0.8125rem] lg:flex-col">
      {VIEWS.map((view) => {
        const current = view === query.view;
        return (
          <Link
            key={view}
            // A view starts clean: keeping filters would make its count look wrong.
            href={inboxHref({ view, sort: query.sort })}
            aria-current={current ? "page" : undefined}
            className={`flex shrink-0 items-center justify-between gap-3 rounded-full px-3 py-1.5 whitespace-nowrap hover:bg-tint ${current ? "bg-tint font-semibold text-brand" : ""}`}
          >
            {VIEW_LABEL[view]}
            <span className="text-xs text-muted-foreground tabular-nums">{counts[view]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
