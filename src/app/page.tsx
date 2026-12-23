import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { SearchBox } from "@/components/search/search-box";
import { ForumList } from "@/components/forum/card";
import { TopicGrid } from "@/components/topic-grid";
import { buttonClass } from "@/components/ui/button";
import { link, sectionTitle } from "@/components/ui/styles";
import { getDb } from "@/db/client";
import { listForum } from "@/db/forum";
import { navTopics, popular } from "@/lib/content/cached";
import { parseForum } from "@/lib/forum/query";

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

/** Read on every visit, so a question made private is gone at once. The guides come from the cache, so they still show if this fails. */
async function latestQuestions() {
  try {
    return (await listForum(getDb(), parseForum({ sort: "newest" }), 3)).rows;
  } catch (error) {
    console.error("The latest questions could not be read", error);
    return [];
  }
}

export default async function HomePage() {
  // Read for each visit (from cache), so the site builds without a database.
  await connection();
  const [topics, guides, questions] = await Promise.all([navTopics(), popular(), latestQuestions()]);
  return (
    <div>
      <section className="settle mx-auto max-w-2xl py-8 text-center sm:py-14">
        <h1 className="mb-7 text-3xl leading-tight font-bold tracking-tight text-balance sm:text-display">How can we help?</h1>
        <div data-home-search>
          <SearchBox hint />
        </div>
        {guides.length > 0 && (
          <p className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {guides.slice(0, 3).map((guide) => (
              <Link key={guide.slug} href={`/docs/${guide.topic}/${guide.slug}`} className="underline-offset-4 hover:text-brand hover:underline">
                {guide.title}
              </Link>
            ))}
          </p>
        )}
      </section>

      <section aria-label="Topics" className="settle settle-late">
        <TopicGrid topics={topics} heading="h3" className="lg:grid-cols-3" />
      </section>

      {questions.length > 0 && (
        <section aria-labelledby="community" className="mt-16">
          <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
            <h2 id="community" className={sectionTitle}>Recent from the community</h2>
            <Link href="/community" className="group inline-flex shrink-0 items-center gap-1 text-sm font-medium text-brand">
              See all
              <ArrowRight aria-hidden className="size-4 transition-transform duration-[120ms] group-hover:translate-x-1" />
            </Link>
          </div>
          <ForumList rows={questions} now={new Date()} heading="h3" />
        </section>
      )}

      {/* The negative margin takes back the page's own bottom space, so the gap above and below is the same. */}
      <section aria-labelledby="stuck" className="mt-16 -mb-10 flex flex-col gap-5 rounded-panel bg-tint p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <h2 id="stuck" className={sectionTitle}>Still stuck?</h2>
          <p className="mt-1 text-muted-foreground">
            Send the team a ticket and follow the answer here. Cannot sign in? <Link href="/contact" className={link}>Contact us</Link>.
          </p>
        </div>
        <Link href="/tickets/new" className={`${buttonClass()} shrink-0`}>Open a ticket</Link>
      </section>
    </div>
  );
}
