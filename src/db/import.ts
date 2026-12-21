import { parseGuides } from "@/lib/content/parse-guides";
import { NEEDS_REVIEW, TOPICS } from "@/lib/content/topics";
import type { Database } from "./client";
import { articles, faqs, topics } from "./schema";

export type FaqSeed = { topic: string; question: string; answer: string };

/** Adds what is missing. Never changes a row that exists. */
export async function importContent(db: Database, markdown: string, faqSeeds: FaqSeed[]) {
  await db
    .insert(topics)
    .values(TOPICS.map(({ slug, title }, position) => ({ slug, title, position })))
    .onConflictDoNothing();
  const saved = await db.select().from(topics);
  const topicId = (slug: string | undefined) => {
    const topic = saved.find((t) => t.slug === slug);
    if (!topic) throw new Error(`Unknown topic: ${slug}`);
    return topic.id;
  };

  const guideRows = parseGuides(markdown).flatMap(({ topic, guides }) => {
    const id = topicId(TOPICS.find((t) => t.heading === topic)?.slug);
    return guides.map((guide, position) => ({
      ...guide,
      topicId: id,
      position,
      status: NEEDS_REVIEW.has(guide.slug) ? ("draft" as const) : ("published" as const),
    }));
  });
  const addedGuides = await db
    .insert(articles)
    .values(guideRows)
    .onConflictDoNothing()
    .returning({ id: articles.id });

  const addedFaqs = await db
    .insert(faqs)
    .values(
      faqSeeds.map(({ topic, question, answer }, position) => ({
        topicId: topicId(topic),
        question,
        answer,
        position,
        status: "published" as const,
      })),
    )
    .onConflictDoNothing()
    .returning({ id: faqs.id });

  return { guides: addedGuides.length, faqs: addedFaqs.length };
}
