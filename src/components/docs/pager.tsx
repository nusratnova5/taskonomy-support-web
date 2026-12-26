import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

type Stop = { href: string; title: string };

/** The label over the title, with the arrow beside the title: on the left for the page before, on the right for the page after. */
function Side({ stop, label, next }: { stop: Stop; label: string; next?: boolean }) {
  const Icon = next ? ChevronRight : ChevronLeft;
  return (
    <Link
      href={stop.href}
      rel={next ? "next" : "prev"}
      className={`group grid w-full max-w-full items-center gap-x-2 gap-y-1 rounded-panel border border-border p-4 transition-colors duration-[120ms] hover:border-brand ${next ? "col-start-2 grid-cols-[1fr_auto] text-right" : "grid-cols-[auto_1fr]"}`}
    >
      <span className={`text-sm text-muted-foreground ${next ? "col-start-1" : "col-start-2"}`}>{label}</span>
      <span title={stop.title} className={`row-start-2 truncate font-medium transition-colors group-hover:text-brand ${next ? "col-start-1" : "col-start-2"}`}>{stop.title}</span>
      <Icon aria-hidden className={`row-start-2 size-4 shrink-0 self-center text-muted-foreground transition-colors group-hover:text-brand ${next ? "col-start-2" : "col-start-1"}`} />
    </Link>
  );
}

/** The end of a page: the page before and after, in the order of the menu. */
export function Pager({ previous, next }: { previous?: Stop; next?: Stop }) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="Previous and next page" className="mt-10 grid grid-cols-2 gap-4">
      {previous && <Side stop={previous} label="Previous" />}
      {next && <Side stop={next} label="Next" next />}
    </nav>
  );
}
