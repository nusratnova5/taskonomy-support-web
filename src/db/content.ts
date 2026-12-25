/** Public reads. Every query here is limited to published content. */
import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { intro } from "@/lib/content/intro";
import type { Database } from "./client";
import { articleRatings, articles, faqs, topics } from "./schema";

const published = eq(articles.status, "published");

/** Every topic with its published guides; a topic without any is left out. */
export async function navTopics(db: Database) {
  const rows = await db
    .select({ slug: topics.slug, title: topics.title, guide: articles.slug, guideTitle: articles.title })
    .from(topics)
    .innerJoin(articles, and(eq(articles.topicId, topics.id), published))
    .orderBy(asc(topics.position), asc(topics.title), asc(articles.position), asc(articles.title));
  return [...Map.groupBy(rows, (row) => row.slug)].map(([slug, list]) => ({
    slug,
    title: list[0].title,
    guides: list.map((row) => ({ slug: row.guide, title: row.guideTitle })),
  }));
}

const guidesIn = (db: Database, topicId: number) =>
  db
    .select({ slug: articles.slug, title: articles.title, body: articles.body, updatedAt: articles.updatedAt })
    .from(articles)
    .where(and(eq(articles.topicId, topicId), published))
    .orderBy(asc(articles.position), asc(articles.title));

export async function getTopic(db: Database, slug: string) {
  const [topic] = await db.select().from(topics).where(eq(topics.slug, slug));
  if (!topic) return null;
  const list = await guidesIn(db, topic.id);
  if (!list.length) return null;
  return {
    slug: topic.slug,
    title: topic.title,
    // The newest change to any guide in it.
    updatedAt: new Date(Math.max(...list.map((guide) => guide.updatedAt.getTime()))),
    articles: list.map(({ slug, title, body }) => ({ slug, title, about: intro(body) })),
  };
}

export async function getArticle(db: Database, topicSlug: string, slug: string) {
  const [row] = await db
    .select({
      id: articles.id,
      title: articles.title,
      body: articles.body,
      updatedAt: articles.updatedAt,
      topicId: topics.id,
      topicSlug: topics.slug,
      topicTitle: topics.title,
    })
    .from(articles)
    .innerJoin(topics, eq(articles.topicId, topics.id))
    .where(and(eq(articles.slug, slug), eq(topics.slug, topicSlug), published));
  if (!row) return null;
  const related = await db
    .select({ slug: articles.slug, title: articles.title })
    .from(articles)
    .where(and(eq(articles.topicId, row.topicId), ne(articles.id, row.id), published))
    .orderBy(asc(articles.position))
    .limit(5);
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    updatedAt: row.updatedAt,
    topic: { slug: row.topicSlug, title: row.topicTitle },
    related,
  };
}

/** Signing in first, as nothing works before it. Then most "helpful" votes, then the order the team gave them. */
export async function popularArticles(db: Database, limit: number) {
  const votes = sql<number>`count(${articleRatings.id}) filter (where ${articleRatings.helpful})`;
  return db
    .select({ slug: articles.slug, title: articles.title, topic: topics.slug })
    .from(articles)
    .innerJoin(topics, eq(articles.topicId, topics.id))
    .leftJoin(articleRatings, eq(articleRatings.articleId, articles.id))
    .where(published)
    .groupBy(articles.id, topics.id)
    .orderBy(desc(eq(articles.slug, "sign-in")), desc(votes), asc(topics.position), asc(articles.position))
    .limit(limit);
}

export async function listFaqs(db: Database) {
  return db
    .select({ id: faqs.id, question: faqs.question, answer: faqs.answer, topic: topics.title })
    .from(faqs)
    .innerJoin(topics, eq(faqs.topicId, topics.id))
    .where(eq(faqs.status, "published"))
    .orderBy(asc(topics.position), asc(faqs.position), asc(faqs.id));
}

export async function publishedPaths(db: Database): Promise<string[]> {
  const rows = await db
    .select({ topic: topics.slug, slug: articles.slug })
    .from(articles)
    .innerJoin(topics, eq(articles.topicId, topics.id))
    .where(published)
    .orderBy(asc(topics.position), asc(articles.position));
  return [...new Set(rows.flatMap((r) => [`/docs/${r.topic}`, `/docs/${r.topic}/${r.slug}`]))];
}
