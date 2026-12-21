import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { changelog } from "@/lib/content/cached";
import { day } from "@/lib/dates";

export const metadata: Metadata = { title: "What's new", description: "Product updates in Taskonomy." };

export default function ChangelogPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  await connection();
  const entries = await changelog();
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">What&apos;s new</h1>
      {entries.length === 0 && <p className="mt-4 text-muted-foreground">No updates yet.</p>}
      {entries.map((entry) => (
        <article key={entry.id} id={`update-${entry.id}`} className="mt-8 border-t border-border pt-6">
          <p className="text-sm text-muted-foreground">
            <time dateTime={entry.releasedOn}>{day(entry.releasedOn)}</time>
          </p>
          <h2 className="mt-1 mb-3 text-xl font-semibold text-balance">{entry.title}</h2>
          <Markdown source={entry.body} />
        </article>
      ))}
    </section>
  );
}
