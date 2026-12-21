import { parseGuides } from "@/lib/content/parse-guides";
import { NEEDS_REVIEW, TOPICS } from "@/lib/content/topics";
import type { Database } from "./client";
import { articles, changelogEntries, components, faqs, topics } from "./schema";

export type FaqSeed = { topic: string; question: string; answer: string };

/**
 * First-time fill only. Once a table has content the team owns it, so nothing
 * they deleted or renamed comes back.
 */
export async function importContent(db: Database, markdown: string, faqSeeds: FaqSeed[]) {
  const [hasGuides, hasFaqs] = await Promise.all([db.$count(articles), db.$count(faqs)]);
  if (hasGuides && hasFaqs) return { guides: 0, faqs: 0 };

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

  let addedGuides = 0;
  if (!hasGuides) {
    const rows = parseGuides(markdown).flatMap(({ topic, guides }) => {
      const id = topicId(TOPICS.find((t) => t.heading === topic)?.slug);
      return guides.map((guide, position) => ({
        ...guide,
        topicId: id,
        position,
        status: NEEDS_REVIEW.has(guide.slug) ? ("draft" as const) : ("published" as const),
      }));
    });
    addedGuides = (await db.insert(articles).values(rows).returning({ id: articles.id })).length;
  }

  let addedFaqs = 0;
  if (!hasFaqs) {
    const rows = faqSeeds.map(({ topic, question, answer }, position) => ({
      topicId: topicId(topic),
      question,
      answer,
      position,
      status: "published" as const,
    }));
    addedFaqs = (await db.insert(faqs).values(rows).returning({ id: faqs.id })).length;
  }

  return { guides: addedGuides, faqs: addedFaqs };
}

export type ChangelogSeed = { date: string; title: string; body: string };

const PARTS = ["Web app", "Sign-in", "Meetings", "Email"];

/** First-time fill only, like importContent. */
export async function importUpdates(db: Database, seeds: ChangelogSeed[]) {
  const [hasEntries, hasParts] = await Promise.all([db.$count(changelogEntries), db.$count(components)]);
  const entries =
    hasEntries || !seeds.length
      ? []
      : await db
          .insert(changelogEntries)
          .values(seeds.map(({ date, title, body }) => ({ releasedOn: date, title, body, status: "published" as const })))
          .returning({ id: changelogEntries.id });
  const parts = hasParts
    ? []
    : await db.insert(components).values(PARTS.map((name, position) => ({ name, position }))).returning({ id: components.id });
  return { entries: entries.length, components: parts.length };
}
