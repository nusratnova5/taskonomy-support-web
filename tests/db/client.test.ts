import { inspect } from "node:util";
import { sql } from "drizzle-orm";
import { expect, it } from "vitest";
import { createDb } from "@/db/client";

it("does not wait forever for the database, or crash when a connection drops", async () => {
  const db = createDb("postgres://localhost:5432/taskonomy_support_test");
  expect(db.$client.options.connectionTimeoutMillis).toBe(3000);
  expect(db.$client.listenerCount("error")).toBe(1);
  await db.$client.end();
});

it("logs a failed query without the values, which can be a customer's words", async () => {
  const db = createDb("postgres://localhost:5432/taskonomy_support_test");
  const error = await db.execute(sql`select ${"my pin is 9999"}::text from missing_table`).catch((e: unknown) => e);
  await db.$client.end();
  const logged = inspect(error);
  expect(logged).not.toContain("9999");
  expect(logged).toContain("Failed query: select $1::text from missing_table");
  expect(logged).toContain("missing_table\" does not exist");
  expect(logged).toContain("client.test.ts");
});
