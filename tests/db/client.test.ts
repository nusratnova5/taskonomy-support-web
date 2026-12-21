import { expect, it } from "vitest";
import { createDb } from "@/db/client";

it("does not wait forever for the database, or crash when a connection drops", async () => {
  const db = createDb("postgres://localhost:5432/taskonomy_support_test");
  expect(db.$client.options.connectionTimeoutMillis).toBe(3000);
  expect(db.$client.listenerCount("error")).toBe(1);
  await db.$client.end();
});
