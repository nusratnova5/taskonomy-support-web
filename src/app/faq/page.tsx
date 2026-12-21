import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { faqList } from "@/lib/content/cached";
import { OpenTarget } from "./open-target";

export const metadata: Metadata = { title: "FAQ", description: "Short answers about Taskonomy." };

export default function FaqPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  await connection();
  const byTopic = Map.groupBy(await faqList(), (faq) => faq.topic);
  return (
    <section className="mx-auto max-w-2xl">
      <OpenTarget />
      <h1 className="text-2xl font-bold">Frequently asked questions</h1>
      {[...byTopic].map(([topic, list]) => (
        <div key={topic} className="mt-8">
          <h2 className="font-semibold">{topic}</h2>
          {list.map((faq) => (
            <details key={faq.id} id={`faq-${faq.id}`} className="border-b border-border py-3">
              <summary className="cursor-pointer">{faq.question}</summary>
              <div className="mt-2 text-muted-foreground">
                <Markdown source={faq.answer} />
              </div>
            </details>
          ))}
        </div>
      ))}
    </section>
  );
}
