import { sectionTitle } from "@/components/ui/styles";
import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Markdown } from "@/components/markdown";
import { PageHeader } from "@/components/ui/page-header";
import { faqList } from "@/lib/content/cached";
import { anchor } from "@/lib/content/headings";
import { OpenTarget } from "./open-target";

export const metadata: Metadata = { title: "FAQ", description: "Short answers about Taskonomy." };

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default async function FaqPage() {
  await connection();
  const byTopic = Map.groupBy(await faqList(), (faq) => faq.topic);
  return (
    <section className="mx-auto max-w-2xl">
      <OpenTarget />
      <PageHeader title="Frequently asked questions" />
      {byTopic.size > 1 && (
        <nav aria-label="Topics" className="mb-4 flex flex-wrap gap-2 text-sm">
          {[...byTopic.keys()].map((topic) => (
            <a key={topic} href={`#${anchor(topic)}`} className="rounded-control border border-border px-3 py-1.5 transition-colors duration-[120ms] hover:bg-tint">
              {topic}
            </a>
          ))}
        </nav>
      )}
      {[...byTopic].map(([topic, list]) => (
        <div key={topic} id={anchor(topic)} className="mt-10 scroll-mt-6">
          <h2 className={`mb-1 ${sectionTitle}`}>{topic}</h2>
          {list.map((faq) => (
            <details key={faq.id} id={`faq-${faq.id}`} className="fold group border-b border-border">
              <summary className="flex cursor-pointer list-none items-center gap-3 py-4 font-medium hover:text-brand [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">{faq.question}</span>
                <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <div className="pb-4 text-muted-foreground">
                <Markdown source={faq.answer} />
              </div>
            </details>
          ))}
        </div>
      ))}
    </section>
  );
}
