"use client";

import type { ReactNode } from "react";
import { closeDetails, dismiss } from "@/components/ui/details";

/** One round button that opens the account links, so the header stays a single quiet row. */
export function AccountDropdown({ initials, children }: { initials: string; children: ReactNode }) {
  return (
    <details className="pop relative" {...dismiss}>
      <summary
        aria-label={`Account menu, ${initials}`}
        className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full bg-tint text-xs font-semibold text-brand hover:bg-border [&::-webkit-details-marker]:hidden"
      >
        {initials}
      </summary>
      {/* Focusable, so a click inside does not count as leaving in Safari. */}
      <div
        tabIndex={-1}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a,button:not([aria-pressed])")) closeDetails(event.currentTarget);
        }}
        className="absolute right-0 top-full z-20 mt-2 w-60 rounded-field border border-border bg-surface p-1 text-sm text-foreground shadow-float"
      >
        {children}
      </div>
    </details>
  );
}
