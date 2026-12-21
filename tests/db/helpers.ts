import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDb } from "@/db/client";

export const db = createDb(
  process.env.TEST_DATABASE_URL ?? "postgres://localhost:5432/taskonomy_support_test",
);

export const setup = () => migrate(db, { migrationsFolder: "drizzle" });
export const empty = () => db.execute(sql`truncate table users, agents`);
export const close = () => db.$client.end();
