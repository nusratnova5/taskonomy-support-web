/** Public reads for the changelog. */
import { desc, eq } from "drizzle-orm";
import type { Database } from "./client";
import { changelogEntries } from "./schema";

export async function listEntries(db: Database) {
  return db
    .select()
    .from(changelogEntries)
    .where(eq(changelogEntries.status, "published"))
    .orderBy(desc(changelogEntries.releasedOn), desc(changelogEntries.id));
}
