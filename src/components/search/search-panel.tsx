"use client";

import { Search } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isMac, opensSearch } from "@/lib/search/box";
import { SearchBox } from "./search-box";

// An icon on small screens; from xl up a wide box that says what it does and which keys open it.
const trigger = "flex h-10 items-center justify-center gap-2 rounded-field border border-input px-3 max-lg:size-11 max-lg:border-transparent text-muted-foreground transition-colors duration-[120ms] hover:bg-tint xl:w-56 xl:justify-between";
const key = "hidden min-w-10 justify-center rounded-control border border-border bg-muted px-1 font-sans text-xs xl:inline-flex";

/** The keys that open search on this computer. Empty until the page is in the browser, where it is known. */
const useKeysHint = () => useSyncExternalStore(() => () => {}, () => (isMac() ? "⌘K" : "Ctrl K"), () => "");

function Panel() {
  // A new box each time it opens. The last one stays while the panel fades out.
  const [round, setRound] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const home = path === "/";
  const hint = useKeysHint();

  function show() {
    // The home page already has the box in view.
    const onPage = document.querySelector<HTMLInputElement>("[data-home-search] input");
    // Pages already left are kept hidden in the document, so it must be a visible one.
    if (onPage?.checkVisibility()) return onPage.focus();
    setRound((count) => count + 1);
    dialog.current?.showModal();
  }

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (!opensSearch(event, isMac(), target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      event.preventDefault();
      show();
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);

  // Closed when the page changes underneath it.
  useEffect(() => () => dialog.current?.close(), [path]);

  return (
    <>
      {!home && (
        // A plain link until the script has loaded.
        <a href="/search" aria-keyshortcuts="Meta+K Control+K" className={trigger} onClick={(event) => { event.preventDefault(); show(); }}>
          <span className="flex items-center gap-2">
            <Search aria-hidden className="size-4" />
            {/* The visible words are the name, so a voice command that says them works. Without them, the icon alone is named "Search". */}
            <span className="hidden xl:inline">Search…</span>
            <span className="sr-only xl:hidden">Search</span>
          </span>
          <kbd className={key}>{hint}</kbd>
        </a>
      )}
      <dialog
        ref={dialog}
        aria-label="Search"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="panel mx-auto mt-16 w-[min(36rem,calc(100%-1.5rem))] overflow-visible bg-transparent text-base text-foreground backdrop:bg-black/50"
      >
        {round > 0 && (
          // Room below for the results, which float under the box.
          <div className="min-h-[60vh]" onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}>
            <SearchBox key={round} autoFocus onDone={() => dialog.current?.close()} />
          </div>
        )}
      </dialog>
    </>
  );
}

export function SearchPanel() {
  return (
    <Suspense>
      <Panel />
    </Suspense>
  );
}
