"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

/** The filters behind "More filters". Open from the start when one is in use, so nothing filters the list unseen; after that only the reader closes it. */
export function MoreFilters({ used, children }: { used: number; children: ReactNode }) {
  const [open, setOpen] = useState(used > 0);
  return (
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="fold group/more">
      <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1 rounded-control px-2 text-xs font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
        {used > 0 ? `More filters · ${used}` : "More filters"}
        <ChevronDown aria-hidden className="size-3 transition-transform duration-[120ms] group-open/more:rotate-180" />
      </summary>
      <div className="pt-2">{children}</div>
    </details>
  );
}
