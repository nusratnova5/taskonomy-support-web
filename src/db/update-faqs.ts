import { and, eq } from "drizzle-orm";
import type { Database } from "./client";
import type { FaqSeed } from "./import";
import { auditLog, faqs, topics } from "./schema";

const ACTOR = "content:update";

/** Questions, by what happened to them. */
type FaqUpdate = { added: string[]; updated: string[]; kept: string[]; missing: string[]; current: string[] };

/**
 * Brings a new version of the FAQ file to a site that already has FAQs. New
 * questions are added. An answer is replaced only while it is still the old one,
 * and a question the team deleted or reworded does not come back. The order
 * follows the file for every question the team has not moved.
 */
export async function updateFaqs(db: Database, before: FaqSeed[], after: FaqSeed[], { apply = false } = {}): Promise<FaqUpdate> {
  const old = new Map(before.map((faq, position) => [faq.question, { ...faq, position }]));
  const result: FaqUpdate = { added: [], updated: [], kept: [], missing: [], current: [] };

  await db.transaction(async (tx) => {
    // Locked, so nobody's edit is lost between reading and writing.
    const saved = new Map((await tx.select().from(faqs).for("update")).map((row) => [row.question, row]));
    const topicIds = new Map((await tx.select({ slug: topics.slug, id: topics.id }).from(topics)).map((topic) => [topic.slug, topic.id]));

    for (const [position, { topic, question, answer }] of after.entries()) {
      const row = saved.get(question);
      const was = old.get(question);
      if (!row) {
        const topicId = topicIds.get(topic);
        if (was || !topicId) {
          result.missing.push(question);
          continue;
        }
        result.added.push(question);
        if (!apply) continue;
        await tx.insert(faqs).values({ topicId, question, answer, position, status: "published" });
        await tx.insert(auditLog).values({ actor: ACTOR, action: "add faq", target: question });
        continue;
      }
      if (apply && was && row.position === was.position && position !== row.position) await tx.update(faqs).set({ position }).where(eq(faqs.id, row.id));
      if (row.answer === answer) result.current.push(question);
      else if (!was || row.answer !== was.answer) result.kept.push(question);
      else {
        result.updated.push(question);
        if (!apply) continue;
        await tx.update(faqs).set({ answer, updatedAt: new Date() }).where(and(eq(faqs.id, row.id), eq(faqs.answer, was.answer)));
        await tx.insert(auditLog).values({ actor: ACTOR, action: "update faq", target: question });
      }
    }
  });

  return result;
}
