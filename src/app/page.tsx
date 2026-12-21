import Link from "next/link";
import { connection } from "next/server";
import { SearchBox } from "@/components/search/search-box";
import { popular, status, topics } from "@/lib/content/cached";

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default async function HomePage() {
  // Read for each visit (from cache), so the site builds without a database.
  await connection();
  const [notice, guides] = await Promise.all([StatusNotice(), Guides()]);
  return (
    <>
      {notice}
      <section className="mx-auto max-w-2xl py-6 text-center">
        <h1 className="mb-6 text-3xl font-bold text-balance sm:text-4xl">How can we help?</h1>
        <div data-home-search>
          <SearchBox />
        </div>
        <p className="mt-4 text-muted-foreground">
          <Link href="/tickets/new" className="underline">Open a ticket</Link>
          {" · "}
          <Link href="/contact" className="underline">Cannot sign in? Contact us</Link>
        </p>
      </section>

      {guides}
    </>
  );
}

async function Guides() {
  const [topicList, popularList] = await Promise.all([topics(), popular()]);
  return (
    <>
      <section aria-labelledby="topics" className="mt-8">
        <h2 id="topics" className="text-xl font-semibold">Topics</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topicList.map((topic) => (
            <li key={topic.slug}>
              <Link href={`/docs/${topic.slug}`} className="block h-full rounded-lg border border-border bg-card p-4 hover:border-brand">
                <span className="font-medium">{topic.title}</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {topic.guides} {topic.guides === 1 ? "guide" : "guides"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="popular" className="mt-10">
        <h2 id="popular" className="text-xl font-semibold">Popular guides</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {popularList.map((guide) => (
            <li key={guide.slug}>
              <Link href={`/docs/${guide.topic}/${guide.slug}`} className="underline">
                {guide.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

async function StatusNotice() {
  const { overall, active } = await status();
  if (overall === "operational" && active.length === 0) return null;
  return (
    <p className="mb-4 rounded-lg border border-warning p-3 text-center">
      {active[0]?.title ?? "Some parts of Taskonomy are affected."}{" "}
      <Link href="/status" className="underline">See status</Link>
    </p>
  );
}
