import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { TopicIcon } from "@/components/topic-icon";
import { PageHeader } from "@/components/ui/page-header";
import { navTopics } from "@/lib/content/cached";

export const metadata: Metadata = { title: "Docs", description: "Guides for every part of Taskonomy." };

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default async function DocsPage() {
  await connection();
  const topics = await navTopics();
  return (
    <div className="min-w-0">
      <PageHeader title="Docs" />
      <ul className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
        {topics.map((topic) => (
          <li key={topic.slug}>
            <h2 className="flex items-center gap-3 text-heading font-semibold">
              <TopicIcon slug={topic.slug} />
              <Link href={`/docs/${topic.slug}`} className="hover:text-brand">{topic.title}</Link>
            </h2>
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
    </div>
  );
}
