"use client";

import { ChevronDown, List } from "lucide-react";
import { useRef } from "react";
import { closeDetails, dismiss } from "@/components/ui/details";
import { overline } from "@/components/ui/styles";
import { DRAWER } from "./sidebar";
import { useCurrentSection } from "./toc";

/**
 * For screens without the side columns, kept under the header while the page scrolls: Browse guides opens the menu drawer, and
 * On this page lists the sections of the page, with the one being read on its button. Gone where both columns are in view.
 */
export function DocsBar({ items = [] }: { items?: { text: string; id: string }[] }) {
  const bar = useRef<HTMLDivElement>(null);
  // The header and this bar are above what is read.
  const current = useCurrentSection(bar, items, 128);
  const contents = items.length > 1;
  return (
    // 64px is the header; it covers the top of this bar, so the two never show a gap.
    <div ref={bar} className={`docs-bar sticky top-16 z-10 mb-6 flex items-center gap-1 border-b border-border bg-background py-1 ${contents ? "xl:hidden" : "lg:hidden"}`}>
      <button
        type="button"
        className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-control px-3 text-sm font-medium transition-colors duration-[120ms] hover:bg-tint lg:hidden"
        onClick={() => (document.getElementById(DRAWER) as HTMLDialogElement | null)?.showModal()}
      >
        <List aria-hidden className="size-4 text-brand" /> Browse guides
      </button>
      {contents && <span aria-hidden className="h-5 w-px shrink-0 bg-border lg:hidden" />}
      {contents && (
        <details className="pop group min-w-0 flex-1" {...dismiss}>
          <summary className="flex min-h-10 w-full cursor-pointer list-none items-center justify-between gap-2 rounded-control px-3 text-sm text-muted-foreground transition-colors duration-[120ms] hover:bg-tint hover:text-foreground [&::-webkit-details-marker]:hidden">
            <span className="truncate">{items.find((item) => item.id === current)?.text ?? "On this page"}</span>
            <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <nav aria-label="Contents" className="absolute inset-x-0 top-full z-20 mt-1 max-h-[calc(100dvh-10rem)] overflow-y-auto overscroll-contain rounded-panel border border-border bg-surface p-2 text-sm shadow-float">
            <p className={`px-3 py-2 ${overline}`}>On this page</p>
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    aria-current={current === item.id ? "location" : undefined}
                    onClick={(event) => closeDetails(event.currentTarget)}
                    className={`block rounded-control px-3 py-2 break-words transition-colors duration-[120ms] hover:bg-tint ${current === item.id ? "font-medium text-brand" : ""}`}
                  >
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </details>
      )}
    </div>
  );
}
