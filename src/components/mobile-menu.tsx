"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, type ReactNode, type Ref } from "react";

function Details({ ref, children }: { ref?: Ref<HTMLDetailsElement>; children: ReactNode }) {
  return (
    <details
      ref={ref}
      className="pop group"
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
      <summary aria-label="Menu" className="flex size-11 cursor-pointer list-none items-center justify-center rounded-control hover:bg-tint [&::-webkit-details-marker]:hidden">
        <Menu aria-hidden className="size-5" />
      </summary>
      <div className="absolute inset-x-3 top-full z-20 flex flex-col gap-2 rounded-panel border border-border bg-surface p-3 shadow-float">
        {children}
      </div>
    </details>
  );
}

function ByPath({ children }: { children: ReactNode }) {
  const path = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  // Closed again after going back or forward. Not a `key`: the 404 page is built under another address, so it would not match.
  useEffect(() => {
    const details = menu.current;
    return () => {
      if (details) details.open = false;
    };
  }, [path]);
  return <Details ref={menu}>{children}</Details>;
}

export function MobileMenu({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Details>{children}</Details>}>
      <ByPath>{children}</ByPath>
    </Suspense>
  );
}
