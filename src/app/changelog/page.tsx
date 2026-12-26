import type { Metadata } from "next";
import { connection } from "next/server";
import { sectionTitle } from "@/components/ui/styles";
import { Markdown } from "@/components/markdown";
import { PageHeader } from "@/components/ui/page-header";
import { changelog } from "@/lib/content/cached";
import { day } from "@/lib/dates";

export const metadata: Metadata = { title: "What's new", description: "Product updates in Taskonomy." };

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default async function ChangelogPage() {
  await connection();
  const entries = await changelog();
  return (
    <section className="max-w-3xl">
      <PageHeader title="What's new" descriptionClassName="sm:text-lg" description="What changed in Taskonomy, newest first." />
      {entries.length === 0 && <p className="text-muted-foreground">No updates yet.</p>}
      {entries.map((entry) => (
        // The date sits beside its entry on wider screens, along one line.
        <article key={entry.id} id={`update-${entry.id}`} className="grid scroll-mt-6 sm:grid-cols-[8rem_minmax(0,1fr)]">
          <p className="pt-1 text-sm text-muted-foreground">
            <time dateTime={entry.releasedOn}>{day(entry.releasedOn)}</time>
          </p>
          <div className="min-w-0 pb-8 sm:border-l sm:border-border sm:pl-8 changelog-entry">
            <h2 className={`mb-3 text-balance break-words ${sectionTitle}`}>{entry.title}</h2>
            <Markdown source={entry.body} />
          </div>
        </article>
      ))}
    </section>
  );
}
