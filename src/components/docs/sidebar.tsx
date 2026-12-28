"use client";

import { ChevronDown, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useId, useRef, useState } from "react";
import { TopicGlyph } from "@/components/topic-icon";
import { overline } from "@/components/ui/styles";
import { groupTopics } from "@/lib/content/topic-groups";

type Topic = { slug: string; title: string; guides: { slug: string; title: string }[] };

function Tree({ topics, path }: { topics: Topic[]; path: string }) {
  // The menu is drawn twice, in the column and in the drawer, so each copy needs its own ids.
  const prefix = useId();
  // What the person opened or closed by hand. Going to another page starts again from the topic they are in.
  const [chosen, setChosen] = useState<{ path: string; open: Record<string, boolean> }>({ path, open: {} });
  if (chosen.path !== path) setChosen({ path, open: {} });
  return (
    <div className="space-y-5">
      {groupTopics(topics).map((group) => (
        <div key={group.label}>
          <p className={`${overline} mb-1.5 px-2.5`}>{group.label}</p>
          <ul>
      {group.topics.map((topic) => {
        const here = path === `/docs/${topic.slug}` || path.startsWith(`/docs/${topic.slug}/`);
        const open = chosen.open[topic.slug] ?? here;
        const list = `${prefix}-guides-${topic.slug}`;
        const topicPage = path === `/docs/${topic.slug}`;
        return (
          <li key={topic.slug}>
            {/* The name opens the topic's page; the arrow at the end opens and closes its list. Two controls, so each says what it does. */}
            <div className="flex gap-1">
              <Link
                href={`/docs/${topic.slug}`}
                aria-current={topicPage ? "page" : undefined}
                className={`flex min-h-8 min-w-0 flex-1 items-center gap-2 rounded-control py-1 pr-2 pl-3 break-words transition-colors duration-[120ms] hover:bg-brand/10 hover:text-brand ${topicPage ? "font-semibold text-brand" : here ? "font-medium" : ""}`}
              >
                <TopicGlyph slug={topic.slug} className="size-4 shrink-0 text-brand" />
                {topic.title}
              </Link>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={list}
                aria-label={`${topic.title} guides`}
                onClick={() => setChosen({ path, open: { ...chosen.open, [topic.slug]: !open } })}
                className="flex size-8 shrink-0 items-center justify-center rounded-control text-muted-foreground transition-colors duration-[120ms] hover:bg-brand/10 hover:text-brand"
              >
                <ChevronDown aria-hidden className={`size-4 transition-transform duration-200 ${open ? "" : "-rotate-90"}`} />
              </button>
            </div>
            <div id={list} data-closed={open ? undefined : ""} className="reveal">
              <div>
                <ul className="ml-4">
                  {topic.guides.map((guide) => {
                    const href = `/docs/${topic.slug}/${guide.slug}`;
                    return (
                      <li key={guide.slug}>
                        <Link
                          href={href}
                          aria-current={path === href ? "page" : undefined}
                          className={`flex min-h-8 items-center border-s-[3px] py-1 pr-1 pl-3 transition-colors duration-[120ms] ${path === href ? "border-brand font-semibold text-brand" : "border-foreground/10 text-muted-foreground hover:text-foreground"}`}
                        >
                          {guide.title}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </li>
        );
      })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Current({ topics }: { topics: Topic[] }) {
  return <Tree topics={topics} path={usePathname()} />;
}

function Nav({ topics }: { topics: Topic[] }) {
  return (
    <nav aria-label="Guides">
      <Suspense fallback={<Tree topics={topics} path="" />}>
        <Current topics={topics} />
      </Suspense>
    </nav>
  );
}

export const DRAWER = "docs-drawer";

/** A column on wide screens; a drawer below that, opened by `BrowseDocs`. */
export function Sidebar({ topics }: { topics: Topic[] }) {
  const drawer = useRef<HTMLDialogElement>(null);
  return (
    <>
      {/* Scrolls by itself when taller than the window. The padding leaves room for focus rings. */}
      <div className="-m-1 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto p-1 lg:sticky lg:top-22 lg:block lg:rounded-panel lg:bg-tint lg:p-3">
        <Nav topics={topics} />
      </div>
      {/* Beside the column, not inside it: hidden with it when a phone is turned, an open drawer would still block the page. */}
      <dialog
        ref={drawer}
        id={DRAWER}
        aria-label="Guides"
        // A chosen guide, or a click outside, closes it.
        onClick={(event) => (event.target === event.currentTarget || (event.target as HTMLElement).closest("a")) && event.currentTarget.close()}
        className="drawer overscroll-contain m-0 h-dvh max-h-none w-[min(20rem,85vw)] border-r border-border bg-surface text-foreground backdrop:bg-black/50"
      >
        <div className="p-3">
          <button type="button" aria-label="Close" className="mb-2 ml-auto flex rounded-control p-2 hover:bg-tint" onClick={() => drawer.current?.close()}>
            <X aria-hidden className="size-5" />
          </button>
          <Nav topics={topics} />
        </div>
      </dialog>
    </>
  );
}
