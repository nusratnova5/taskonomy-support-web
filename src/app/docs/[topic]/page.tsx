import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { RowLink } from "@/components/ui/row-link";
import { topic as getTopic } from "@/lib/content/cached";

export async function generateMetadata({ params }: PageProps<"/docs/[topic]">): Promise<Metadata> {
  const topic = await getTopic((await params).topic);
  return { title: topic?.title ?? "Not found", description: topic && `Taskonomy guides: ${topic.title}.` };
}

// Checked before anything is sent, so a missing page answers 404.
export const instant = false;

export default async function TopicPage({ params }: Pick<PageProps<"/docs/[topic]">, "params">) {
  const topic = await getTopic((await params).topic);
  if (!topic) notFound();
  return (
    <section className="min-w-0 max-w-2xl">
      <PageHeader title={topic.title} crumbs={[{ href: "/", label: "Support" }]} />
      <ul className="divide-y divide-border border-y border-border">
        {topic.articles.map((article) => (
          <li key={article.slug}>
            <RowLink href={`/docs/${topic.slug}/${article.slug}`} title={article.title} />
          </li>
        ))}
      </ul>
    </section>
  );
}
