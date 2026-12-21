import { sql } from "drizzle-orm";
import type { Database } from "./client";
import { searchLog } from "./schema";

export type Hit = { kind: "guide" | "faq"; title: string; href: string };

const MAX_QUERY = 200;

/** Letters and digits only, so nothing typed can break the query syntax. */
function toPrefixQuery(query: string): string {
  const words = query.slice(0, MAX_QUERY).match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.map((word) => `${word}:*`).join(" & ");
}

export async function searchContent(db: Database, query: string): Promise<Hit[]> {
  const prefix = toPrefixQuery(query);
  if (!prefix) return [];
  const match = sql`to_tsquery('english', ${prefix})`;
  const { rows } = await db.execute<Hit>(sql`
    select kind, title, href from (
      select 'guide' as kind, a.title, '/docs/' || t.slug || '/' || a.slug as href,
             ts_rank(a.search, ${match}) as rank
      from articles a join topics t on t.id = a.topic_id
      where a.status = 'published' and a.search @@ ${match}
      union all
      select 'faq', f.question, '/faq#faq-' || f.id, ts_rank(f.search, ${match})
      from faqs f
      where f.status = 'published' and f.search @@ ${match}
    ) hits
    order by rank desc, title
    limit 20
  `);
  return rows;
}

export async function logSearch(db: Database, query: string, results: number): Promise<void> {
  await db.insert(searchLog).values({ query: query.slice(0, MAX_QUERY), results });
}
