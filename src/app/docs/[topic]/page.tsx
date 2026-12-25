import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pager } from "@/components/docs/pager";
import { DocLayout } from "@/components/docs/doc-layout";
import { PageHeader } from "@/components/ui/page-header";
import { cardLink, sectionTitle } from "@/components/ui/styles";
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
  const contents = note ? [{ id: "before", text: "Before you start" }, { id: "guides", text: "Guides in this section" }] : [];
  return (
    <DocLayout contents={contents} header={<PageHeader title={topic.title} description={introTopic(topic.slug)} crumbs={[{ href: "/docs", label: "Docs" }]} />}>
      {note && (
        <section aria-labelledby="before" className="mb-8 max-w-3xl space-y-4 leading-relaxed">
          <h2 id="before" className={sectionTitle}>Before you start</h2>
          <p>{note}</p>
        </section>
      )}
      <h2 id="guides" className={sectionTitle}>Guides in this section</h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {topic.articles.map((article) => (
          <li key={article.slug}>
            <Link
              href={`/docs/${topic.slug}/${article.slug}`}
              className={`${cardLink} flex h-full flex-col gap-2 p-4 sm:p-6`}
            >
              <span className="text-heading font-semibold break-words">{article.title}</span>
              {article.about && <span className="line-clamp-3 text-sm text-muted-foreground">{article.about}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-muted-foreground">Last updated {day(topic.updatedAt)}</p>
      <Pager
        previous={before ? { href: `/docs/${before.slug}`, title: before.title } : undefined}
        next={after ? { href: `/docs/${after.slug}`, title: after.title } : undefined}
      />
    </DocLayout>
  );
}
