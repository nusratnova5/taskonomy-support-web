import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema> & { $client: Pool };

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
