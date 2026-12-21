import { is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "@/db/schema";

// Supabase serves the public schema over its web API, so a table without
// row level security can be read with the publishable key.
describe("row level security", () => {
  it("is on for every table", () => {
    const tables = Object.values(schema as Record<string, unknown>).filter((value) => is(value, PgTable));
    const open = tables.map((table) => getTableConfig(table)).filter((config) => !config.enableRLS);
    expect(tables.length).toBeGreaterThan(0);
    expect(open.map((config) => config.name)).toEqual([]);
  });
});
