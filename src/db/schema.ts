import { sql } from "drizzle-orm";
import { check, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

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
