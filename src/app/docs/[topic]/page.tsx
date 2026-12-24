import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrowseDocs } from "@/components/docs/sidebar";
import { StillStuck } from "@/components/still-stuck";
import { PageHeader } from "@/components/ui/page-header";
import { RowLink } from "@/components/ui/row-link";
import { aboutTopic } from "@/lib/content/topics";
import { topic as getTopic } from "@/lib/content/cached";

export async function generateMetadata({ params }: PageProps<"/docs/[topic]">): Promise<Metadata> {
  const topic = await getTopic((await params).topic);
  return { title: topic?.title ?? "Not found", description: topic && `Taskonomy guides: ${topic.title}.` };
}

// Rendered in full on the server, so it reads without JavaScript. proxy.ts answers 404 for a missing page.
export const instant = false;

export default async function TopicPage({ params }: Pick<PageProps<"/docs/[topic]">, "params">) {
  const topic = await getTopic((await params).topic);
  if (!topic) notFound();
  return (
    <section className="min-w-0">
      <PageHeader title={topic.title} description={aboutTopic(topic.slug)} crumbs={[{ href: "/docs", label: "Guides" }]} />
      <BrowseDocs />
      <ul className="divide-y divide-border border-y border-border">
        {topic.articles.map((article) => (
          <li key={article.slug}>
            <RowLink href={`/docs/${topic.slug}/${article.slug}`} title={article.title} />
          </li>
        ))}
      </ul>
      <StillStuck />
    </section>
  );
}
