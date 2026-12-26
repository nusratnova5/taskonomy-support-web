"use client";

import { ArrowUpDown, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useTransition, type ReactNode } from "react";
import { Menu } from "@/components/ui/menu";
import { PUBLIC_STATUS_LABEL, type PublicStatus } from "@/lib/forum/public";
import { FORUM_SORTS, FORUM_SORT_LABEL, forumHref, type ForumQuery, type ForumSort } from "@/lib/forum/query";

/** Closed without an answer is rare, so it is only under All. */
const TABS: (PublicStatus | undefined)[] = [undefined, "open", "answered", "solved"];

const choice = "flex h-11 items-center gap-2 text-sm transition-colors duration-[120ms] hover:text-foreground";

type Props = {
  query: ForumQuery;
  topics: { id: number; title: string }[];
  /** The results. They dim while new ones load. */
  children: ReactNode;
};

/** Status, topic and sort. Every choice is also a link, so it works without script. Words to search for are found by the site search. */
export function ForumFilters({ query, topics, children }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // A choice shows as made at once, before its results arrive.
  const [shown, setShown] = useOptimistic(query);
  const tabs = useRef<HTMLElement>(null);
  // Where the person is heading, so a second quick choice adds to the first.
  const wanted = useRef(query);

  useEffect(() => {
    if (!pending) wanted.current = query;
  }, [query, pending]);

  function go(change: Partial<ForumQuery>, how: "push" | "replace" = "push") {
    const next = { ...wanted.current, ...change, page: 1 };
    if (forumHref(next) === forumHref(wanted.current)) return;
    wanted.current = next;
    startTransition(() => {
      setShown(next);
      router[how](forumHref(next), { scroll: false });
    });
  }

  function clear() {
    go({ q: "", topicId: undefined, status: undefined });
    // Clear goes away, so the focus moves to All. Not to the box: that would open a phone's keyboard.
    tabs.current?.querySelector("a")?.focus();
  }

  const link = (change: Partial<ForumQuery>) => forumHref({ ...shown, ...change, page: 1 });
  const topic = topics.find((item) => item.id === shown.topicId);

  return (
    <>
      <div className="sm:flex sm:items-center sm:justify-between sm:gap-6 sm:border-b sm:border-border">
        <nav ref={tabs} aria-label="Status" className="flex gap-6 border-b border-border text-sm sm:border-0">
          {TABS.map((status) => {
            const current = shown.status === status;
            return (
              <Link
                key={status ?? "all"}
                href={link({ status })}
                scroll={false}
                aria-current={current ? "true" : undefined}
                onNavigate={(event) => {
                  event.preventDefault();
                  go({ status });
                }}
                className={`-mb-px flex h-11 items-center border-b-2 transition-colors duration-[120ms] ${current ? "border-brand font-medium" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {status ? PUBLIC_STATUS_LABEL[status] : "All"}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-6 text-muted-foreground">
          {(shown.q || shown.topicId || shown.status) && (
            <Link
              href={link({ q: "", topicId: undefined, status: undefined })}
              scroll={false}
              onNavigate={(event) => {
                event.preventDefault();
                clear();
              }}
              className={choice}
            >
              Clear
            </Link>
          )}
          <div className="relative order-first sm:order-none">
            <Menu
              label={`Topic: ${topic?.title ?? "Any topic"}`}
              value={String(shown.topicId ?? "")}
              items={[{ value: "", label: "Any topic", href: link({ topicId: undefined }) }, ...topics.map(({ id, title }) => ({ value: String(id), label: title, href: link({ topicId: id }) }))]}
              onPick={(value) => go({ topicId: Number(value) || undefined })}
              className={`${choice} ${topic ? "font-medium text-brand hover:text-brand" : ""}`}
              panel="left-0 w-56 sm:right-0 sm:left-auto"
              trigger={<><span className="max-w-40 truncate">{topic?.title ?? "Topic"}</span><ChevronDown aria-hidden className="size-4 shrink-0" /></>}
            />
          </div>
          <div className="relative ml-auto sm:ml-0">
            <Menu
              label={`Sort by: ${FORUM_SORT_LABEL[shown.sort]}`}
              value={shown.sort}
              items={FORUM_SORTS.map((sort) => ({ value: sort, label: FORUM_SORT_LABEL[sort], href: link({ sort }) }))}
              onPick={(value) => go({ sort: value as ForumSort })}
              className={choice}
              panel="right-0 w-44"
              trigger={<><ArrowUpDown aria-hidden className="size-4 shrink-0" /><span className="whitespace-nowrap">{FORUM_SORT_LABEL[shown.sort]}</span></>}
            />
          </div>
        </div>
      </div>

      {/* Dims only when the wait is long enough to notice, so quick results do not flicker. */}
      <div aria-busy={pending} className={`transition-opacity duration-[120ms] ${pending ? "opacity-50 delay-200" : ""}`}>{children}</div>
    </>
  );
}
