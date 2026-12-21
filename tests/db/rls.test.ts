import { is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "@/db/schema";

// Managed Postgres hosts can serve the public schema over a web API, where a table
// without row level security is readable by anyone.
describe("row level security", () => {
  it("is on for every table", () => {
    const tables = Object.values(schema as Record<string, unknown>).filter((value) => is(value, PgTable));
    const open = tables.map((table) => getTableConfig(table)).filter((config) => !config.enableRLS);
    expect(tables.length).toBeGreaterThan(0);
    expect(open.map((config) => config.name)).toEqual([]);
  });
});
