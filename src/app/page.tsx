import { ArrowRight, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { SearchBox } from "@/components/search/search-box";
import { TopicIcon } from "@/components/topic-icon";
import { buttonClass } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { navTopics, popular, status } from "@/lib/content/cached";

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default async function HomePage() {
  // Read for each visit (from cache), so the site builds without a database.
  await connection();
  const [{ overall, active }, topics, guides] = await Promise.all([status(), navTopics(), popular()]);
  return (
    <div className="mx-auto max-w-5xl">
      {(overall !== "operational" || active.length > 0) && (
        <Link href="/status" className="flex items-center justify-center gap-2 rounded-field border border-warning px-4 py-2.5 text-center">
          <TriangleAlert aria-hidden className="size-4 shrink-0 text-warning" />
          <span className="min-w-0 break-words">{active[0]?.title ?? "Some parts of Taskonomy are affected."}</span>
          <span className="shrink-0 underline">See status</span>
        </Link>
      )}

      <section className="settle mx-auto max-w-2xl py-8 text-center sm:py-14">
        <h1 className="mb-7 text-[1.875rem] leading-tight font-bold tracking-tight text-balance sm:text-[2.75rem]">How can we help?</h1>
        <div data-home-search>
          <SearchBox hint />
        </div>
        {guides.length > 0 && (
          <p className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span>Popular:</span>
            {guides.slice(0, 3).map((guide) => (
              <Link key={guide.slug} href={`/docs/${guide.topic}/${guide.slug}`} className="underline-offset-4 hover:text-brand hover:underline">
                {guide.title}
              </Link>
            ))}
          </p>
        )}
      </section>

      <section aria-labelledby="topics" className="settle settle-late">
        <h2 id="topics" className="sr-only">Topics</h2>
        <ul className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic) => (
            <li key={topic.slug}>
              <h3 className="flex items-center gap-3 text-[1.0625rem] font-semibold">
                <TopicIcon slug={topic.slug} />
                <Link href={`/docs/${topic.slug}`} className="hover:text-brand">{topic.title}</Link>
              </h3>
              <ul className="mt-3 border-t border-border pt-2">
                {topic.guides.slice(0, 3).map((guide) => (
                  <li key={guide.slug}>
                    <Link href={`/docs/${topic.slug}/${guide.slug}`} className="block py-1.5 text-muted-foreground transition-colors duration-[120ms] hover:text-brand">
                      {guide.title}
                    </Link>
                  </li>
                ))}
              </ul>
              {topic.guides.length > 3 && (
                <Link href={`/docs/${topic.slug}`} className="group mt-1 inline-flex items-center gap-1 text-sm font-medium text-brand">
                  All {topic.guides.length} guides
                  <ArrowRight aria-hidden className="size-4 transition-transform duration-[120ms] group-hover:translate-x-1" />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>

      <Panel className="mt-14 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold">Still stuck?</h2>
          <p className="text-muted-foreground">Send the team a ticket and follow the answer here.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/tickets/new" className={buttonClass()}>Open a ticket</Link>
          <Link href="/contact" className={buttonClass("secondary")}>Cannot sign in?</Link>
        </div>
      </Panel>
    </div>
  );
}
