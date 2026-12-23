import { ChevronDown, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { field } from "@/components/form-styles";
import { buttonClass } from "@/components/ui/button";
import { PUBLIC_STATUSES, PUBLIC_STATUS_LABEL } from "@/lib/forum/public";
import { FORUM_SORTS, FORUM_SORT_LABEL, type ForumQuery } from "@/lib/forum/query";

/** A plain form with the browser's own lists, so it works before, and without, any script. */
export function ForumFilters({ query, topics }: { query: ForumQuery; topics: { id: number; title: string }[] }) {
  const set = [query.q, query.topicId, query.status, query.sort !== "activity"].filter(Boolean).length;
  return (
    <details className="group fold rounded-panel border border-border bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-center gap-2 rounded-panel px-4 py-3 font-medium transition-colors duration-[120ms] hover:bg-tint [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal aria-hidden className="size-4 text-brand" />
        Filter results
        {set > 0 && <span className="rounded-full bg-tint px-2 py-0.5 text-xs text-brand">{set} set</span>}
        <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform duration-[120ms] group-open:rotate-180" />
      </summary>
      <form action="/forum" className="grid gap-4 border-t border-border p-4 sm:grid-cols-3 sm:p-5">
        <label className="block sm:col-span-3">
          Search
          <input type="search" name="q" defaultValue={query.q} maxLength={200} autoComplete="off" placeholder="Words in a question or an answer…" className={field} />
        </label>
        <label className="block">
          Topic
          <select name="topic" defaultValue={query.topicId ?? ""} className={field}>
            <option value="">Any topic</option>
            {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}</option>)}
          </select>
        </label>
        <label className="block">
          Status
          <select name="status" defaultValue={query.status ?? ""} className={field}>
            <option value="">Any status</option>
            {PUBLIC_STATUSES.map((status) => <option key={status} value={status}>{PUBLIC_STATUS_LABEL[status]}</option>)}
          </select>
        </label>
        <label className="block">
          Sort by
          <select name="sort" defaultValue={query.sort} className={field}>
            {FORUM_SORTS.map((sort) => <option key={sort} value={sort}>{FORUM_SORT_LABEL[sort]}</option>)}
          </select>
        </label>
        <div className="flex items-center gap-2 sm:col-span-3">
          <button type="submit" className={buttonClass()}>Show results</button>
          {set > 0 && <Link href="/forum" className={buttonClass("quiet")}>Clear</Link>}
        </div>
      </form>
    </details>
  );
}
