"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { overline } from "@/components/ui/styles";

type Item = { text: string; id: string };

/** The section being read, found with script. `offset` is the height of what sticks to the top of the window. */
export function useCurrentSection(inside: RefObject<HTMLElement | null>, items: Item[], offset: number) {
  const [current, setCurrent] = useState("");

  useEffect(() => {
    // Looked up inside this guide: pages left earlier stay hidden in the document.
    const article = inside.current?.closest("article");
    if (!article) return;
    const seen = new Set<string>();
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) seen.add(entry.target.id);
          else seen.delete(entry.target.id);
        }
        const first = items.find((item) => seen.has(item.id));
        if (first) setCurrent(first.id);
      },
      { rootMargin: `-${offset}px 0px -60% 0px` },
    );
    for (const item of items) {
      const heading = article.querySelector(`#${CSS.escape(item.id)}`);
      if (heading) watcher.observe(heading);
    }
    return () => watcher.disconnect();
  }, [inside, items, offset]);

  return current;
}

/** Plain links; with script, the section being read is marked. */
export function Toc({ items }: { items: Item[] }) {
  const nav = useRef<HTMLElement>(null);
  // The top 64px are under the header.
  const current = useCurrentSection(nav, items, 64);

  return (
    <nav ref={nav} aria-label="Contents" className="text-sm">
      <p className={`mb-3 ${overline}`}>On this page</p>
      <ul className="border-l border-border">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={current === item.id ? "location" : undefined}
              className={`-ml-px block border-l-2 py-1 pl-3 break-words hover:text-brand ${current === item.id ? "border-brand text-brand" : "border-transparent text-muted-foreground"}`}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
