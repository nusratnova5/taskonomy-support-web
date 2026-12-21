import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
    <section className="mx-auto max-w-2xl">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/" className="underline">Support</Link>
      </nav>
      <h1 className="mt-2 text-2xl font-bold">{topic.title}</h1>
      <ul className="mt-6 divide-y divide-border rounded-lg border border-border">
        {topic.articles.map((article) => (
          <li key={article.slug}>
            <Link href={`/docs/${topic.slug}/${article.slug}`} className="block p-4 hover:bg-card">
              {article.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
