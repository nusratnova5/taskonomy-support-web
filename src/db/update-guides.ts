import { and, eq } from "drizzle-orm";
import { parseGuides } from "@/lib/content/parse-guides";
import type { Database } from "./client";
import { articles, auditLog } from "./schema";

const ACTOR = "content:update";

/** Addresses of the guides, by what happened to them. */
export type GuideUpdate = { updated: string[]; kept: string[]; missing: string[]; current: string[] };

const read = (markdown: string) => parseGuides(markdown).flatMap(({ guides }) => guides);

/**
 * Brings a new version of the guides file to a site that already has guides.
 * A guide is replaced only while it still has the old title and text, so the
 * team's own edits stay. Topic, order and draft state never change.
 */
export async function updateGuides(db: Database, before: string, after: string, { apply = false } = {}): Promise<GuideUpdate> {
  const old = new Map(read(before).map((guide) => [guide.slug, guide]));
  const result: GuideUpdate = { updated: [], kept: [], missing: [], current: [] };

  await db.transaction(async (tx) => {
    const rows = await tx.select({ slug: articles.slug, title: articles.title, body: articles.body }).from(articles);
    const saved = new Map(rows.map((row) => [row.slug, row]));

    for (const { slug, title, body } of read(after)) {
      const row = saved.get(slug);
      const was = old.get(slug);
      if (!row) result.missing.push(slug);
      else if (row.title === title && row.body === body) result.current.push(slug);
      else if (!was || row.title !== was.title || row.body !== was.body) result.kept.push(slug);
      else if (!apply) result.updated.push(slug);
      else {
        // Compared again here, in case someone saved since the guides were read.
        const changed = await tx
          .update(articles)
          .set({ title, body, updatedAt: new Date() })
          .where(and(eq(articles.slug, slug), eq(articles.title, was.title), eq(articles.body, was.body)))
          .returning({ id: articles.id });
        if (!changed.length) result.kept.push(slug);
        else {
          await tx.insert(auditLog).values({ actor: ACTOR, action: "update guide", target: slug });
          result.updated.push(slug);
        }
      }
    }
  });

  return result;
}
