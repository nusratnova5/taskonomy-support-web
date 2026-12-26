"use client";

import { useEffect, useRef, useState } from "react";
import { TopicGlyph } from "@/components/topic-icon";
import { overline } from "@/components/ui/styles";

export type FaqTopic = { id: string; label: string };

/** The topics as a list beside the questions on a large screen, a single scrolling row on a small one. The topic being read is marked. */
export function TopicNav({ topics }: { topics: FaqTopic[] }) {
  const [active, setActive] = useState(topics[0]?.id);
  // After a click the chosen topic stays marked, even when the page is too short to scroll it to the top. Reading on takes it back.
  const chosen = useRef<string | null>(null);
  useEffect(() => {
    // The topic being read is the last one whose top has passed just under the header.
    const update = () => {
      if (chosen.current) return;
      let current = topics[0]?.id;
      for (const topic of topics) {
        const element = document.getElementById(topic.id);
        if (element && element.getBoundingClientRect().top <= 120) current = topic.id;
      }
      setActive(current);
    };
    const release = () => {
      chosen.current = null;
    };
    update();
    // A reload or a link puts the page back where it was only after this has run, sometimes without a scroll event, so look again.
    const later = [0, 150, 600].map((wait) => window.setTimeout(update, wait));
    window.addEventListener("load", update);
    window.addEventListener("hashchange", update);
    window.addEventListener("scroll", update, { passive: true });
    for (const event of ["wheel", "touchmove", "keydown"]) window.addEventListener(event, release, { passive: true });
    return () => {
      for (const timer of later) window.clearTimeout(timer);
      window.removeEventListener("load", update);
      window.removeEventListener("hashchange", update);
      window.removeEventListener("scroll", update);
      for (const event of ["wheel", "touchmove", "keydown"]) window.removeEventListener(event, release);
    };
  }, [topics]);
  return (
    <nav
      aria-label="Topics"
      className="-mx-4 mb-12 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:sticky lg:top-24 lg:mx-0 lg:mb-0 lg:block lg:self-start lg:overflow-visible lg:rounded-panel lg:bg-tint lg:p-3 lg:pb-3 [&::-webkit-scrollbar]:hidden"
    >
      <p className={`${overline} mb-1.5 px-2.5 max-lg:hidden`}>Topics</p>
      {topics.map((topic) => (
        <a
          key={topic.id}
          href={`#${topic.id}`}
          onClick={(event) => {
            chosen.current = topic.id;
            setActive(topic.id);
            const target = document.getElementById(topic.id);
            if (!target) return;
            // Glides to the topic. Left as a plain jump for people who ask for less motion.
            event.preventDefault();
            const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            target.scrollIntoView({ behavior: still ? "auto" : "smooth" });
            window.history.replaceState(null, "", `#${topic.id}`);
          }}
          aria-current={active === topic.id ? "true" : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap transition-colors duration-[120ms] lg:flex lg:min-h-8 lg:rounded-none lg:border-s-[3px] lg:bg-transparent lg:py-1 lg:pr-1 lg:pl-2.5 lg:text-base lg:whitespace-normal ${
            active === topic.id ? "bg-brand/10 font-medium text-brand lg:border-brand lg:bg-transparent lg:font-semibold" : "bg-muted text-muted-foreground hover:text-foreground lg:border-foreground/10 lg:text-foreground lg:hover:text-brand"
          }`}
        >
          <TopicGlyph slug={topic.id} className="size-4 shrink-0 text-brand max-lg:hidden" />
          {topic.label}
        </a>
      ))}
    </nav>
  );
}
