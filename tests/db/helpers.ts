import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDb } from "@/db/client";
import { users } from "@/db/schema";

export const db = createDb(
  process.env.TEST_DATABASE_URL ?? "postgres://localhost:5432/taskonomy_support_test",
);

export const setup = () => migrate(db, { migrationsFolder: "drizzle" });
export const empty = () => db.execute(sql`truncate table tags, ticket_tags, users, sessions, accounts, verifications, two_factors, rate_limits, agents, topics, articles, faqs, article_ratings, pictures, search_log, audit_log, tickets, ticket_messages, ticket_reads, message_likes, attachments, guest_links, saved_replies, rate_events, limits, changelog_entries, components, incidents, incident_updates, email_log restart identity cascade`);
export const close = () => db.$client.end();

/** Confirmed accounts for these addresses: a team role only works for someone who has one. */
export const join = (...emails: string[]) => db.insert(users).values(emails.map((email) => ({ email, emailVerified: true }))).onConflictDoNothing();
