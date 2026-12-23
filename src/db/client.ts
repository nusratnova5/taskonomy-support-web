import { inspect } from "node:util";
import { DrizzleQueryError } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// The message of a failed query lists its values, such as what a customer wrote. This is what gets logged instead.
Object.defineProperty(DrizzleQueryError.prototype, inspect.custom, {
  configurable: true,
  value(this: DrizzleQueryError) {
    return (this.stack ?? "").replace(this.message, () => `Failed query: ${this.query}\n${this.cause}`);
  },
});

export type Database = NodePgDatabase<typeof schema> & { $client: Pool };

/** What a transaction hands to its callback. */
export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export function createDb(url: string): Database {
  const pool = new Pool({ connectionString: url, connectionTimeoutMillis: 3000 });
  // Without a listener, a dropped idle connection is an unhandled error.
  pool.on("error", (error) => console.error("Database connection lost", error));
  return drizzle(pool, { schema });
}

const globalForDb = globalThis as unknown as { supportDb?: Database };

/** One pool per process, also across dev reloads. */
export function getDb(): Database {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Missing or invalid settings: DATABASE_URL");
  globalForDb.supportDb ??= createDb(url);
  return globalForDb.supportDb;
}
