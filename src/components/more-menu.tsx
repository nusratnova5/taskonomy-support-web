"use client";

import { Ellipsis } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { closeDetails, dismiss } from "@/components/ui/details";

/** For someone with no account menu: one icon that opens the settings, so the bar keeps only what they act on. */
export function MoreMenu() {
  return (
    <details className="pop relative" {...dismiss}>
      <summary
        aria-label="More options"
        data-tip="More options"
        className="flex size-10 cursor-pointer list-none items-center justify-center rounded-control text-muted-foreground transition-colors duration-[120ms] hover:bg-tint hover:text-foreground [&::-webkit-details-marker]:hidden"
      >
        <Ellipsis aria-hidden className="size-5" />
      </summary>
      {/* Focusable, so a click inside does not count as leaving in Safari. */}
      <div
        tabIndex={-1}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a,button:not([aria-pressed])")) closeDetails(event.currentTarget);
        }}
        className="absolute right-0 top-full z-20 mt-2 w-60 rounded-field border border-border bg-surface p-1 text-sm text-foreground shadow-float"
      >
        <div className="flex items-center justify-between px-3 py-2 text-muted-foreground">
          Theme
          <ThemeToggle />
        </div>
      </div>
    </details>
  );
}
