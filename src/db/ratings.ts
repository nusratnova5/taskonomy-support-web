import { and, eq } from "drizzle-orm";
import type { Database } from "./client";
import { articleRatings, articles } from "./schema";

/** False if there is no published guide with that id. */
export async function rateArticle(
  db: Database,
  articleId: number,
  visitor: string,
  helpful: boolean,
): Promise<boolean> {
  const [article] = await db
    .select({ id: articles.id })
    .from(articles)
    .where(and(eq(articles.id, articleId), eq(articles.status, "published")));
  if (!article) return false;
  await db
    .insert(articleRatings)
    .values({ articleId, visitor, helpful })
    .onConflictDoUpdate({
      target: [articleRatings.articleId, articleRatings.visitor],
      // What was missing goes with a "No" only.
      set: { helpful, ...(helpful && { comment: null }) },
    });
  return true;
}

/** Adds what was missing to a "No". False if this visitor has not said "No" to this guide. */
export async function explainRating(db: Database, articleId: number, visitor: string, comment: string): Promise<boolean> {
  const rows = await db
    .update(articleRatings)
    .set({ comment })
    .where(and(eq(articleRatings.articleId, articleId), eq(articleRatings.visitor, visitor), eq(articleRatings.helpful, false)))
    .returning({ id: articleRatings.id });
  return rows.length > 0;
}
