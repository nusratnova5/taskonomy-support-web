import { FileText } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Pager } from "@/components/docs/pager";
import { DocLayout } from "@/components/docs/doc-layout";
import { DocHeader } from "@/components/docs/doc-header";
import { DocCard, tile } from "@/components/docs/doc-card";
import { sectionTitle } from "@/components/ui/styles";
import { beforeTopic, introTopic } from "@/lib/content/topics";
import { navTopics, topic as getTopic } from "@/lib/content/cached";
import { day } from "@/lib/dates";

export async function generateMetadata({ params }: PageProps<"/docs/[topic]">): Promise<Metadata> {
  const topic = await getTopic((await params).topic);
  return { title: topic?.title ?? "Not found", description: topic && (introTopic(topic.slug) ?? `Taskonomy guides: ${topic.title}.`) };
}

// Rendered in full on the server, so it reads without JavaScript. proxy.ts answers 404 for a missing page.
export const instant = false;

export default async function TopicPage({ params }: Pick<PageProps<"/docs/[topic]">, "params">) {
  const topic = await getTopic((await params).topic);
  if (!topic) notFound();
  // Sideways, to the topic before and after in the menu. The guides are the cards above.
  const all = await navTopics();
  const at = all.findIndex((entry) => entry.slug === topic.slug);
  const before = all[at - 1];
  const after = all[at + 1];
  const note = beforeTopic(topic.slug);
  const contents = [...(note ? [{ id: "before", text: "Before you start" }] : []), { id: "guides", text: "Guides in this section" }];
  return (
    <DocLayout contents={contents} header={<DocHeader title={topic.title} description={introTopic(topic.slug)} crumbs={[{ href: "/docs", label: "Docs" }]} meta={<span>Updated {day(topic.updatedAt)}</span>} />}>
      {note && (
        <section aria-labelledby="before" className="mb-8 max-w-3xl space-y-4 leading-relaxed">
          <h2 id="before" className={sectionTitle}>Before you start</h2>
          <p>{note}</p>
        </section>
      )}
      <h2 id="guides" className={sectionTitle}>Guides in this section</h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {topic.articles.map((article) => (
          // An odd one out takes the whole row, so no card sits alone beside a gap.
          <li key={article.slug} className="md:[&:last-child:nth-child(odd)]:col-span-2">
            <DocCard
              href={`/docs/${topic.slug}/${article.slug}`}
              badge={<span className={`${tile} rounded-field bg-tint text-brand`}><FileText aria-hidden className="size-[1.125rem]" /></span>}
              title={article.title}
              about={article.about ?? undefined}
              foot="Read the guide"
            />
          </li>
        ))}
      </ul>
      <Pager
        previous={before ? { href: `/docs/${before.slug}`, title: before.title } : undefined}
        next={after ? { href: `/docs/${after.slug}`, title: after.title } : undefined}
      />
    </DocLayout>
  );
}
