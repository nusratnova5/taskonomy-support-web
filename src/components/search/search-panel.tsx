"use client";

import { Search } from "lucide-react";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { opensSearch } from "@/lib/search/box";
import { SearchBox } from "./search-box";
import { Shortcut } from "./shortcut";

const trigger = "flex h-10 items-center justify-center gap-2 rounded-field border border-border px-3 max-lg:size-11 text-muted-foreground transition-colors duration-[120ms] hover:bg-tint";

function Panel() {
  // A new box each time it opens. The last one stays while the panel fades out.
  const [round, setRound] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const home = path === "/";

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
      const mac = /Mac|iPhone|iPad/.test(navigator.platform);
      if (!opensSearch(event, mac, target.tagName === "TEXTAREA" || target.isContentEditable)) return;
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
        <a href="/search" aria-label="Search" aria-keyshortcuts="Meta+K Control+K" className={trigger} onClick={(event) => { event.preventDefault(); show(); }}>
          <Search aria-hidden className="size-4" />
          <Shortcut className="hidden xl:inline" />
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
