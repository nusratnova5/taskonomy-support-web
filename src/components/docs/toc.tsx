"use client";

import { MessageCircle } from "lucide-react";
import { overline } from "@/components/ui/styles";
import Link from "next/link";
import { FeedbackDialog } from "./feedback-dialog";
import { useEffect, useRef, useState, type RefObject } from "react";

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
export function Toc({ items, ratedArticle }: { items: Item[]; ratedArticle?: number }) {
  const nav = useRef<HTMLElement>(null);
  // The top 64px are under the header.
  const current = useCurrentSection(nav, items, 64);

  return (
    <nav ref={nav} aria-label="Contents" className="ml-0.5 text-sm">
      <p className={`${overline} mb-2`}>On this page</p>
      <ul className="ms-px py-3">
        {items.map((item) => (
          <li key={item.id} className="group/item">
            <a
              href={`#${item.id}`}
              aria-current={current === item.id ? "location" : undefined}
              className={`block border-s-[3px] py-1.5 pl-3.5 break-words transition-colors duration-[120ms] group-first/item:pt-0 group-last/item:pb-0 hover:text-foreground ${current === item.id ? "border-brand font-semibold text-brand" : "border-foreground/10 text-muted-foreground"}`}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
      <div className="mt-4 border-t border-border pt-4">
        {/* Only on a guide, which has something to rate. */}
        {ratedArticle !== undefined && <FeedbackDialog articleId={ratedArticle} />}
        <Link href="/contact" className="flex min-h-8 items-center gap-2 text-muted-foreground transition-colors duration-[120ms] hover:text-foreground">
          <MessageCircle aria-hidden className="size-4" /> Ask the support team
        </Link>
      </div>
    </nav>
  );
}
