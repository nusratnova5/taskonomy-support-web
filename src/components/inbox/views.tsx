import { ChevronDown } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { inboxHref, VIEW_LABEL, VIEWS, type InboxQuery, type View } from "@/lib/tickets/inbox";

/** The list's title, which opens the other views. */
export function Views({ query, counts }: { query: InboxQuery; counts: Record<View, number> }) {
  return (
    <div className="relative px-3 pt-3">
      <Menu
        label={`View: ${VIEW_LABEL[query.view]}, ${counts[query.view]} tickets`}
        value={query.view}
        // A view starts clean: keeping filters would make its count look wrong.
        items={VIEWS.map((view) => ({ value: view, label: `${VIEW_LABEL[view]}  ·  ${counts[view]}`, href: inboxHref({ view, sort: query.sort }) }))}
        className="flex w-fit items-center gap-1.5 rounded-control"
        trigger={
          <>
            <span className="text-xl font-bold tracking-tight">{VIEW_LABEL[query.view]}</span>
            <span className="text-sm text-muted-foreground tabular-nums">{counts[query.view]}</span>
            <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
          </>
        }
      />
    </div>
  );
}
