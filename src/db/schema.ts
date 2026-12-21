import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** A copy of the Taskonomy account. No passwords here. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const agents = pgTable(
  "agents",
  {
    email: text("email").primaryKey(),
    role: text("role", { enum: ["agent", "admin"] }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [check("agents_role_check", sql`${table.role} in ('agent', 'admin')`)],
);

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });
const id = () => integer("id").primaryKey().generatedAlwaysAsIdentity();
const status = () => text("status", { enum: ["draft", "published"] }).notNull().default("draft");
const position = () => integer("position").notNull().default(0);
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();
const topicId = () =>
  integer("topic_id")
    .notNull()
    .references(() => topics.id, { onDelete: "restrict" });

export const topics = pgTable("topics", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  position: position(),
});

export const articles = pgTable(
  "articles",
  {
    id: id(),
    topicId: topicId(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    status: status(),
    position: position(),
    updatedAt: updatedAt(),
    search: tsvector("search").generatedAlwaysAs(
      sql`setweight(to_tsvector('english', title), 'A') || to_tsvector('english', body)`,
    ),
  },
  (table) => [
    check("articles_status_check", sql`${table.status} in ('draft', 'published')`),
    index("articles_topic_id_idx").on(table.topicId),
    index("articles_search_idx").using("gin", table.search),
  ],
);

export const faqs = pgTable(
  "faqs",
  {
    id: id(),
    topicId: topicId(),
    question: text("question").notNull().unique(),
    answer: text("answer").notNull(),
    status: status(),
    position: position(),
    updatedAt: updatedAt(),
    search: tsvector("search").generatedAlwaysAs(
      sql`setweight(to_tsvector('english', question), 'A') || to_tsvector('english', answer)`,
    ),
  },
  (table) => [
    check("faqs_status_check", sql`${table.status} in ('draft', 'published')`),
    index("faqs_topic_id_idx").on(table.topicId),
    index("faqs_search_idx").using("gin", table.search),
  ],
);

export const articleRatings = pgTable(
  "article_ratings",
  {
    id: id(),
    articleId: integer("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    visitor: uuid("visitor").notNull(),
    helpful: boolean("helpful").notNull(),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex("article_ratings_one_vote_idx").on(table.articleId, table.visitor)],
);

export const searchLog = pgTable("search_log", {
  id: id(),
  query: text("query").notNull(),
  results: integer("results").notNull(),
  createdAt: createdAt(),
});

export const auditLog = pgTable("audit_log", {
  id: id(),
  actor: text("actor").notNull(),
  action: text("action").notNull(),
  target: text("target").notNull(),
  createdAt: createdAt(),
});
