"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { shortcut } from "@/lib/tickets/shortcuts";

/** Next keeps hidden pages in the document, so only what is on screen counts. */
const visible = <T extends HTMLElement>(selector: string) =>
  [...document.querySelectorAll<T>(selector)].filter((element) => element.getClientRects().length > 0);

export function Shortcuts() {
  const router = useRouter();
  useEffect(() => {
    function press(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("[role=menu], dialog[open]")) {
        const target = event.target as HTMLElement;
        if (!/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) && !target.isContentEditable) visible<HTMLAnchorElement>("a[data-close]")[0]?.click();
        return;
      }
      const target = event.target as HTMLElement;
      const typing = target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
      const wanted = shortcut(event.key, typing, event.ctrlKey || event.metaKey || event.altKey);
      if (!wanted) return;
      event.preventDefault();
      if (wanted === "search") return visible("[data-search]")[0]?.focus();
      if (wanted === "reply" || wanted === "note") {
        visible(`[data-tab=${wanted}]`)[0]?.click();
        requestAnimationFrame(() => visible(`[data-box=${wanted}] textarea`)[0]?.focus());
        return;
      }
      const rows = visible<HTMLAnchorElement>("a[data-row]");
      const at = rows.findIndex((row) => row.getAttribute("aria-current") === "page");
      const next = rows[at < 0 ? 0 : at + (wanted === "next" ? 1 : -1)];
      if (next) router.push(next.getAttribute("href")!, { scroll: false });
    }
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [router]);
  return null;
}
