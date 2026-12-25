import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

type Stop = { href: string; title: string };

function Side({ stop, label, next, alone }: { stop: Stop; label: string; next?: boolean; alone?: boolean }) {
  const Icon = next ? ChevronRight : ChevronLeft;
  return (
    <Link href={stop.href} rel={next ? "next" : "prev"} className={`flex max-w-full min-w-0 flex-col gap-1 ${next ? (alone ? "justify-self-start" : "col-start-2 items-end justify-self-end text-right") : "justify-self-start"}`}>
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="group flex max-w-full items-center gap-2 font-medium">
        {!next && <Icon aria-hidden className="size-5 shrink-0 transition-transform duration-[120ms] group-hover:-translate-x-1" />}
        <span title={stop.title} className="min-w-0 truncate group-hover:text-brand">{stop.title}</span>
        {next && <Icon aria-hidden className="size-5 shrink-0 transition-transform duration-[120ms] group-hover:translate-x-1" />}
      </span>
    </Link>
  );
}

/** The end of a page: the page before and after, in the order of the menu. With no previous page, Next starts at the left, so no gap is left beside it. */
export function Pager({ previous, next }: { previous?: Stop; next?: Stop }) {
  if (!previous && !next) return null;
  return (
    <nav aria-label="Previous and next page" className="mt-8 grid grid-cols-2 gap-4 border-t border-border pt-6">
      {previous && <Side stop={previous} label="Previous" />}
      {next && <Side stop={next} label="Next" next alone={!previous} />}
    </nav>
  );
}
