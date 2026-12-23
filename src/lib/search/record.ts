import type { Database } from "@/db/client";
import { hit } from "@/db/rate-limit";
import { logSearch, searchContent } from "@/db/search";
import { withoutNul } from "@/lib/text";

/** One finished search for the reports. Results are counted here, not taken from the browser. */
export async function record(db: Database, query: string, address: string): Promise<void> {
  const typed = withoutNul(query).trim().slice(0, 200);
  if (!typed || !(await hit(db, `record:${address}`, 30, 60_000))) return;
  await logSearch(db, typed, (await searchContent(db, typed)).length);
}
