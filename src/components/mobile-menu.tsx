"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

function Details({ children }: { children: ReactNode }) {
  return (
    <details
      className="group"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }}
      // A chosen link closes the menu; theme buttons leave it open.
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a")) event.currentTarget.open = false;
      }}
    >
      <summary aria-label="Menu" className="flex cursor-pointer list-none rounded-control p-2 hover:bg-tint [&::-webkit-details-marker]:hidden">
        <Menu aria-hidden className="size-5" />
      </summary>
      <div className="absolute inset-x-3 top-full z-20 flex flex-col gap-2 rounded-panel border border-border bg-surface p-3 shadow-float">
        {children}
      </div>
    </details>
  );
}

function ByPath({ children }: { children: ReactNode }) {
  // Closed again after going back or forward.
  return <Details key={usePathname()}>{children}</Details>;
}

export function MobileMenu({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Details>{children}</Details>}>
      <ByPath>{children}</ByPath>
    </Suspense>
  );
}
