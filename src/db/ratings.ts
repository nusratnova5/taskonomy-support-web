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
      set: { helpful },
    });
  return true;
}
