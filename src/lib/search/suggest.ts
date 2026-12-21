import type { Database } from "@/db/client";
import { hit } from "@/db/rate-limit";
import { searchContent, type Hit } from "@/db/search";

export type Suggestion = { status: 200; hits: Hit[] } | { status: 429 };

/** Results while someone types. Nothing is recorded here: see `record`. */
export async function suggest(db: Database, query: string, address: string): Promise<Suggestion> {
  const typed = query.trim().slice(0, 200);
  if (typed.length < 2) return { status: 200, hits: [] };
  if (!(await hit(db, `suggest:${address}`, 120, 60_000))) return { status: 429 };
  return { status: 200, hits: await searchContent(db, typed) };
}
