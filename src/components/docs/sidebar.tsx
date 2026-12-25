"use client";

import { ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useRef, useState } from "react";

type Topic = { slug: string; title: string; guides: { slug: string; title: string }[] };

function Tree({ topics, path }: { topics: Topic[]; path: string }) {
  // What the person opened or closed by hand. Going to another page starts again from the topic they are in.
  const [chosen, setChosen] = useState<{ path: string; open: Record<string, boolean> }>({ path, open: {} });
  if (chosen.path !== path) setChosen({ path, open: {} });
  return (
    <ul className="space-y-1">
      {topics.map((topic) => {
        const here = path === `/docs/${topic.slug}` || path.startsWith(`/docs/${topic.slug}/`);
        const open = chosen.open[topic.slug] ?? here;
        const list = `docs-guides-${topic.slug}`;
        return (
          <li key={topic.slug}>
            {/* The arrow opens and closes the list; the name opens the topic's page. Two controls, so each says what it does. */}
            <div className="flex items-center rounded-control transition-colors duration-[120ms] hover:bg-tint">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={list}
                aria-label={`${topic.title} guides`}
                onClick={() => setChosen({ path, open: { ...chosen.open, [topic.slug]: !open } })}
                className="flex size-9 shrink-0 items-center justify-center rounded-control text-muted-foreground"
              >
                <ChevronRight aria-hidden className={`size-4 transition-transform duration-200 ${open ? "rotate-90" : ""}`} />
              </button>
              <Link
                href={`/docs/${topic.slug}`}
                aria-current={path === `/docs/${topic.slug}` ? "page" : undefined}
                className={`min-w-0 flex-1 py-2 pr-2 font-medium break-words ${path === `/docs/${topic.slug}` ? "text-brand" : ""}`}
              >
                {topic.title}
              </Link>
            </div>
            <div id={list} data-closed={open ? undefined : ""} className="reveal">
              <div>
                <ul className="mt-1 mb-2 ml-4 border-l border-border">
                  {topic.guides.map((guide) => {
                    const href = `/docs/${topic.slug}/${guide.slug}`;
                    return (
                      <li key={guide.slug}>
                        <Link
                          href={href}
                          aria-current={path === href ? "page" : undefined}
                          className={`block py-1 pr-2 pl-4 transition-colors duration-[120ms] hover:text-foreground ${path === href ? "font-medium text-brand" : "text-muted-foreground"}`}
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
  );
}

function Current({ topics }: { topics: Topic[] }) {
  return <Tree topics={topics} path={usePathname()} />;
}

function Nav({ topics }: { topics: Topic[] }) {
  return (
    <nav aria-label="Guides" className="text-sm">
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
      <div className="-m-1 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto p-1 lg:sticky lg:top-22 lg:block">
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
