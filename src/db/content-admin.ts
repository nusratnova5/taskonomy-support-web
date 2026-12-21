/** Team writes. Callers must have checked that the actor is an agent. */
import { eq } from "drizzle-orm";
import { slugify } from "@/lib/content/slug";
import type { Database } from "./client";
import { articles, auditLog, faqs, topics } from "./schema";

export type Result = { id: number } | { error: string };
type Status = "draft" | "published";
type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export type ArticleInput = { id?: number; topicId: number; slug: string; title: string; body: string; status: Status; position: number };
export type FaqInput = { id?: number; topicId: number; question: string; answer: string; status: Status; position: number };
export type TopicInput = { id?: number; slug: string; title: string; position: number };

const UNIQUE = "23505";
const FOREIGN_KEY = "23503";
const NO_ADDRESS = "Give it an address using letters or numbers.";
const GONE = "That item no longer exists.";

const code = (error: unknown): string | undefined =>
  (error as { code?: string })?.code ?? (error as { cause?: { code?: string } })?.cause?.code;

/** Makes one change and its audit entry together, or neither. */
async function change(
  db: Database,
  actor: string,
  action: string,
  messages: Record<string, string>,
  work: (tx: Tx) => Promise<{ id: number; target: string } | undefined>,
): Promise<Result> {
  try {
    return await db.transaction(async (tx) => {
      const row = await work(tx);
      if (!row) return { error: GONE };
      await tx.insert(auditLog).values({ actor, action, target: row.target });
      return { id: row.id };
    });
  } catch (error) {
    const message = messages[code(error) ?? ""];
    if (message) return { error: message };
    throw error;
  }
}

export async function saveArticle(db: Database, actor: string, { id, ...input }: ArticleInput): Promise<Result> {
  const slug = slugify(input.slug || input.title);
  if (!slug) return { error: NO_ADDRESS };
  const values = { ...input, slug, updatedAt: new Date() };
  return change(
    db,
    actor,
    id ? "update guide" : "create guide",
    { [UNIQUE]: "Another guide already has this address.", [FOREIGN_KEY]: "Choose a topic." },
    async (tx) => {
      const returning = { id: articles.id, target: articles.slug };
      const [row] = id
        ? await tx.update(articles).set(values).where(eq(articles.id, id)).returning(returning)
        : await tx.insert(articles).values(values).returning(returning);
      return row;
    },
  );
}

export async function saveFaq(db: Database, actor: string, { id, ...input }: FaqInput): Promise<Result> {
  const values = { ...input, updatedAt: new Date() };
  return change(
    db,
    actor,
    id ? "update FAQ" : "create FAQ",
    { [UNIQUE]: "This question already exists.", [FOREIGN_KEY]: "Choose a topic." },
    async (tx) => {
      const returning = { id: faqs.id, target: faqs.question };
      const [row] = id
        ? await tx.update(faqs).set(values).where(eq(faqs.id, id)).returning(returning)
        : await tx.insert(faqs).values(values).returning(returning);
      return row;
    },
  );
}

export async function saveTopic(db: Database, actor: string, { id, ...input }: TopicInput): Promise<Result> {
  const slug = slugify(input.slug || input.title);
  if (!slug) return { error: NO_ADDRESS };
  const values = { ...input, slug };
  return change(
    db,
    actor,
    id ? "update topic" : "create topic",
    { [UNIQUE]: "Another topic already has this address." },
    async (tx) => {
      const returning = { id: topics.id, target: topics.slug };
      const [row] = id
        ? await tx.update(topics).set(values).where(eq(topics.id, id)).returning(returning)
        : await tx.insert(topics).values(values).returning(returning);
      return row;
    },
  );
}

export const deleteArticle = (db: Database, actor: string, id: number) =>
  change(db, actor, "delete guide", {}, async (tx) => {
    const [row] = await tx.delete(articles).where(eq(articles.id, id)).returning({ id: articles.id, target: articles.slug });
    return row;
  });

export const deleteFaq = (db: Database, actor: string, id: number) =>
  change(db, actor, "delete FAQ", {}, async (tx) => {
    const [row] = await tx.delete(faqs).where(eq(faqs.id, id)).returning({ id: faqs.id, target: faqs.question });
    return row;
  });

export const deleteTopic = (db: Database, actor: string, id: number) =>
  change(
    db,
    actor,
    "delete topic",
    { [FOREIGN_KEY]: "Move or delete its guides and FAQs first.", "23001": "Move or delete its guides and FAQs first." },
    async (tx) => {
      const [row] = await tx.delete(topics).where(eq(topics.id, id)).returning({ id: topics.id, target: topics.slug });
      return row;
    },
  );
