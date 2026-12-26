import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { sectionTitle } from "@/components/ui/styles";
import { Markdown } from "@/components/markdown";
import { StillStuck } from "@/components/still-stuck";
import { PageHeader } from "@/components/ui/page-header";
import { faqList } from "@/lib/content/cached";
import { anchor } from "@/lib/content/headings";
import { HELP } from "@/lib/site";
import { TopicNav } from "./faq-tools";
import { OpenTarget } from "./open-target";

type Faq = Awaited<ReturnType<typeof faqList>>[number];

export const metadata: Metadata = { title: "FAQ", description: "Short answers about Taskonomy." };

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

/** A topic with a single question is not a section of its own: those are gathered under one heading, each keeping its topic as a label. */
const OTHER = "More topics";

function group(byTopic: Map<string, Faq[]>) {
  const own = [...byTopic].filter(([, list]) => list.length > 1);
  const single = [...byTopic].filter(([, list]) => list.length === 1).flatMap(([, list]) => list);
  return { own, single };
}

export default async function FaqPage() {
  await connection();
  const faqs = await faqList();
  const byTopic = Map.groupBy(faqs, (faq) => faq.topic);
  const { own, single } = group(byTopic);
  const topics = [...own.map(([topic]) => ({ id: anchor(topic), label: topic })), ...(single.length ? [{ id: anchor(OTHER), label: OTHER }] : [])];
  // The first answer is open, so it is clear that the rest open too.
  const firstId = own[0]?.[1][0]?.id ?? single[0]?.id;
  const item = (faq: Faq, label?: string) => (
    <details key={faq.id} id={`faq-${faq.id}`} open={faq.id === firstId} className="fold group border-b border-border">
      <summary className="flex cursor-pointer list-none items-center gap-3 py-4 text-base font-semibold hover:text-brand [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          {label && <span className="mb-0.5 block text-xs font-normal text-muted-foreground">{label}</span>}
          {faq.question}
        </span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="max-w-3xl pb-5 text-base text-muted-foreground">
        <Markdown source={faq.answer} />
      </div>
    </details>
  );
  return (
    <section>
      <OpenTarget />
      <PageHeader titleClassName="lg:text-[2.5rem]" descriptionClassName="max-w-3xl sm:text-lg" title="Frequently asked questions" description={<>Short answers to common questions. Select one to open it. Can’t find yours? <Link href={HELP} className="font-medium text-brand underline-offset-4 hover:underline">Get help</Link>.</>} />
      <div className="mt-8 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
        {topics.length > 1 && <TopicNav topics={topics} />}
        <div className="min-w-0">
          {own.map(([topic, list]) => (
            <div key={topic} id={anchor(topic)} className="mb-14 scroll-mt-4 lg:mb-16">
              <h2 className={sectionTitle}>{topic}</h2>
              {list.map((faq) => item(faq))}
            </div>
          ))}
          {single.length > 0 && (
            <div id={anchor(OTHER)} className="mb-14 scroll-mt-4 lg:mb-16">
              <h2 className={sectionTitle}>{OTHER}</h2>
              {single.map((faq) => item(faq, faq.topic))}
            </div>
          )}
        </div>
      </div>
      <StillStuck />
    </section>
  );
}
