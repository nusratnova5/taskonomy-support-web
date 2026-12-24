/** Team writes. Callers must have checked that the actor is an agent. */
import { and, eq, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { slugify } from "@/lib/content/slug";
import type { Database, Tx } from "./client";
import { articles, auditLog, changelogEntries, faqs, topics } from "./schema";

export type Result = { id: number } | { error: string };
type Status = "draft" | "published";

type ArticleInput = { id?: number; version?: string; topicId: number; slug: string; title: string; body: string; status: Status; position: number };
type FaqInput = { id?: number; version?: string; topicId: number; question: string; answer: string; status: Status; position: number };
type TopicInput = { id?: number; slug: string; title: string; position: number };

const UNIQUE = "23505";
const FOREIGN_KEY = "23503";
const RESTRICTED = "23001";
const NO_ADDRESS = "Give it an address using letters or numbers.";
const IN_USE = "Move or delete its guides and FAQs first.";
export const GONE = "That item no longer exists.";
const STALE = "Someone else saved this while you were editing. Copy your text, then reload the page.";

const address = (text: string) => slugify(text).slice(0, 100).replace(/-+$/, "");

/** `version` is the updatedAt the editor was opened with. JavaScript keeps milliseconds only. */
export const unchanged = (column: PgColumn, version?: string) =>
  version ? sql`date_trunc('milliseconds', ${column}) = ${version}::timestamptz` : undefined;

/** Why an edit matched no row: someone saved first, or (undefined) the item is gone. */
export const whyUnsaved = async (tx: Tx, table: typeof articles | typeof faqs | typeof changelogEntries, id: number) =>
  (await tx.$count(table, eq(table.id, id))) ? { error: STALE } : undefined;

const code = (error: unknown): string | undefined =>
  (error as { code?: string })?.code ?? (error as { cause?: { code?: string } })?.cause?.code;

/** Makes one change and its audit entry together, or neither. */
export async function change(
  db: Database,
  actor: string,
  action: string,
  messages: Record<string, string>,
  work: (tx: Tx) => Promise<{ id: number; target: string } | { error: string } | undefined>,
): Promise<Result> {
  try {
    return await db.transaction(async (tx) => {
      const row = await work(tx);
      if (!row) return { error: GONE };
      if ("error" in row) return row;
      await tx.insert(auditLog).values({ actor, action, target: row.target });
      return { id: row.id };
    });
  } catch (error) {
    const message = messages[code(error) ?? ""];
    if (message) return { error: message };
    throw error;
  }
}

export async function saveArticle(db: Database, actor: string, { id, version, ...input }: ArticleInput): Promise<Result> {
  const slug = address(input.slug || input.title);
  if (!slug) return { error: NO_ADDRESS };
  const values = { ...input, slug, updatedAt: new Date() };
  return change(
    db,
    actor,
    id ? "update guide" : "create guide",
    { [UNIQUE]: "Another guide already has this address.", [FOREIGN_KEY]: "Choose a topic." },
    async (tx) => {
      const returning = { id: articles.id, target: articles.slug };
      if (!id) return (await tx.insert(articles).values(values).returning(returning))[0];
      const [row] = await tx
        .update(articles)
        .set(values)
        .where(and(eq(articles.id, id), unchanged(articles.updatedAt, version)))
        .returning(returning);
      return row ?? whyUnsaved(tx, articles, id);
    },
  );
}

export async function saveFaq(db: Database, actor: string, { id, version, ...input }: FaqInput): Promise<Result> {
  const values = { ...input, updatedAt: new Date() };
  return change(
    db,
    actor,
    id ? "update FAQ" : "create FAQ",
    { [UNIQUE]: "This question already exists.", [FOREIGN_KEY]: "Choose a topic." },
    async (tx) => {
      const returning = { id: faqs.id, target: faqs.question };
      if (!id) return (await tx.insert(faqs).values(values).returning(returning))[0];
      const [row] = await tx
        .update(faqs)
        .set(values)
        .where(and(eq(faqs.id, id), unchanged(faqs.updatedAt, version)))
        .returning(returning);
      return row ?? whyUnsaved(tx, faqs, id);
    },
  );
}

export async function saveTopic(db: Database, actor: string, { id, ...input }: TopicInput): Promise<Result> {
  const slug = address(input.slug || input.title);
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
    { [FOREIGN_KEY]: IN_USE, [RESTRICTED]: IN_USE },
    async (tx) => {
      const [row] = await tx.delete(topics).where(eq(topics.id, id)).returning({ id: topics.id, target: topics.slug });
      return row;
    },
  );
