"use client";

import { ChevronRight, List, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useRef } from "react";
import { buttonClass } from "@/components/ui/button";

type Topic = { slug: string; title: string; guides: { slug: string; title: string }[] };

function Tree({ topics, path }: { topics: Topic[]; path: string }) {
  return (
    <ul className="space-y-1">
      {topics.map((topic) => {
        const here = path === `/docs/${topic.slug}` || path.startsWith(`/docs/${topic.slug}/`);
        return (
          <li key={topic.slug}>
            {/* Going to another topic opens it, and closes the one before. */}
            <details open={here} className="fold group">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-control px-2 py-2 font-medium hover:bg-tint [&::-webkit-details-marker]:hidden">
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-90" />
                {topic.title}
              </summary>
              <ul className="mt-1 mb-2 ml-4 space-y-1 border-l border-border pl-6">
                {topic.guides.map((guide) => {
                  const href = `/docs/${topic.slug}/${guide.slug}`;
                  return (
                    <li key={guide.slug}>
                      <Link
                        href={href}
                        aria-current={path === href ? "page" : undefined}
                        className={`block rounded-control px-2 py-2 transition-colors duration-[120ms] hover:bg-tint ${path === href ? "bg-tint font-medium text-brand" : "text-muted-foreground"}`}
                      >
                        {guide.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </details>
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
    <nav aria-label="Docs" className="text-sm">
      <Suspense fallback={<Tree topics={topics} path="" />}>
        <Current topics={topics} />
      </Suspense>
    </nav>
  );
}

/** A column on wide screens; a drawer below that. */
export function Sidebar({ topics }: { topics: Topic[] }) {
  const drawer = useRef<HTMLDialogElement>(null);
  return (
    <>
      <div className="hidden lg:block">
        <Nav topics={topics} />
      </div>
      <div className="lg:hidden">
        <button type="button" className={buttonClass("secondary")} onClick={() => drawer.current?.showModal()}>
          <List aria-hidden className="size-4" /> Browse docs
        </button>
      </div>
      {/* Beside the bar, not inside it: hidden with it when a phone is turned, an open drawer would still block the page. */}
      <dialog
        ref={drawer}
        aria-label="Docs"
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
