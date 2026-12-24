import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { sectionTitle } from "@/components/ui/styles";
import { Markdown } from "@/components/markdown";
import { StillStuck } from "@/components/still-stuck";
import { PageHeader } from "@/components/ui/page-header";
import { faqList } from "@/lib/content/cached";
import { anchor } from "@/lib/content/headings";
import { OpenTarget } from "./open-target";

export const metadata: Metadata = { title: "FAQ", description: "Short answers about Taskonomy." };

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

/**
 * Two fixed columns, so opening an answer never moves a topic across. The topics stay in order:
 * the first ones fill the left column, up to where the two are closest in height.
 */
function twoColumns<T>(topics: [string, T[]][]) {
  // A topic takes one line for its heading and one for each question.
  const height = (list: typeof topics) => list.reduce((sum, [, faqs]) => sum + faqs.length + 1, 0);
  let best = 1;
  let smallest = Infinity;
  for (let split = 1; split < topics.length; split++) {
    const difference = Math.abs(height(topics.slice(0, split)) - height(topics.slice(split)));
    if (difference < smallest) {
      best = split;
      smallest = difference;
    }
  }
  return [topics.slice(0, best), topics.slice(best)];
}

export default async function FaqPage() {
  await connection();
  const faqs = await faqList();
  const byTopic = Map.groupBy(faqs, (faq) => faq.topic);
  const columns = twoColumns([...byTopic]);
  return (
    <section>
      <OpenTarget />
      <PageHeader title="Frequently asked questions" description="Short answers to common questions. Select one to open it." />
      {byTopic.size > 1 && (
        <nav aria-label="Topics" className="mb-4 flex flex-wrap gap-2 text-sm">
          {[...byTopic.keys()].map((topic) => (
            <a key={topic} href={`#${anchor(topic)}`} className="rounded-control border border-border px-3 py-2 transition-colors duration-[120ms] hover:bg-tint">
              {topic}
            </a>
          ))}
        </nav>
      )}
      <div className="mt-8 grid items-start gap-x-12 lg:grid-cols-2">
        {columns.map((topics, index) => (
          <div key={index}>
            {topics.map(([topic, list]) => (
              <div key={topic} id={anchor(topic)} className="mb-8 scroll-mt-6">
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
          </div>
        ))}
      </div>
      <StillStuck />
    </section>
  );
}
