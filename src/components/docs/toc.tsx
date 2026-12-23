"use client";

import { useEffect, useRef, useState } from "react";

/** Plain links; with script, the section being read is marked. */
export function Toc({ items }: { items: { text: string; id: string }[] }) {
  const nav = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState("");

  useEffect(() => {
    // Looked up inside this guide: pages left earlier stay hidden in the document.
    const article = nav.current?.closest("article");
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
      // The top 64px are under the header.
      { rootMargin: "-64px 0px -60% 0px" },
    );
    for (const item of items) {
      const heading = article.querySelector(`#${CSS.escape(item.id)}`);
      if (heading) watcher.observe(heading);
    }
    return () => watcher.disconnect();
  }, [items]);

  return (
    <nav ref={nav} aria-label="Contents" className="text-sm xl:sticky xl:top-22">
      <p className="mb-2 font-semibold">On this page</p>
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
