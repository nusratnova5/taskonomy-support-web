import { sql, type SQL } from "drizzle-orm";
import type { Database } from "./client";
import type { Executor } from "./chats";
import { searchLog } from "./schema";

export type Hit = { kind: "guide" | "faq"; title: string; href: string; topic: string; snippet: string };

const MAX_QUERY = 200;

/** Letters and digits only, so nothing typed can break the query syntax. */
function toPrefixQuery(query: string): string {
  const cleaned = query
    .slice(0, MAX_QUERY)
    .replace(/\p{L}+n['’]t(?!\p{L})/giu, " ") // "doesn't", "can't"
    .replace(/['’](s|re|ve|ll|d|m)(?!\p{L})/giu, " ");
  const words = cleaned.match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.map((word) => `${word}:*`).join(" & ");
}

export async function searchContent(db: Database, query: string): Promise<Hit[]> {
  const prefix = toPrefixQuery(query);
  if (!prefix) return [];
  const stemmed = sql`to_tsquery('english', ${prefix})`;
  // Stemming loses half-typed words ("notifica"), so the words as typed count too.
  // numnode is 0 when only filler words were typed.
  const matches = (column: SQL, text: SQL) => sql`(${column} @@ ${stemmed}
    or (numnode(${stemmed}) > 0 and to_tsvector('simple', ${text}) @@ to_tsquery('simple', ${prefix})))`;
  // Markdown marks and link addresses are taken out, so the line reads as plain text.
  const snippet = (column: SQL) => sql`regexp_replace(ts_headline('english',
    translate(regexp_replace(${column}, ${"\\]\\([^)]*\\)"}, '', 'g'), ${"#*`[]<>_|"}, ''),
    ${stemmed}, 'StartSel="", StopSel="", MaxWords=20, MinWords=10'), ${"\\s+"}, ' ', 'g')`;
  const { rows } = await db.execute<Hit>(sql`
    select kind, title, href, topic, ${snippet(sql`body`)} as snippet from (
      select 'guide' as kind, a.title, '/docs/' || t.slug || '/' || a.slug as href,
             t.title as topic, a.body, ts_rank(a.search, ${stemmed}) as rank
      from articles a join topics t on t.id = a.topic_id
      where a.status = 'published' and ${matches(sql`a.search`, sql`a.title || ' ' || a.body`)}
      union all
      select 'faq', f.question, '/faq#faq-' || f.id, t.title, f.answer, ts_rank(f.search, ${stemmed})
      from faqs f join topics t on t.id = f.topic_id
      where f.status = 'published' and ${matches(sql`f.search`, sql`f.question || ' ' || f.answer`)}
      order by rank desc, title
      limit 20
    ) hits
    order by rank desc, title
  `);
  return rows;
}

export async function logSearch(db: Database, query: string, results: number): Promise<void> {
  await db.insert(searchLog).values({ query: query.slice(0, MAX_QUERY), results });
}

/** Guides sharing any word with a ticket subject. Looser than search on purpose. */
export async function suggestGuides(db: Database, subject: string): Promise<{ title: string; href: string }[]> {
  const words = (subject.slice(0, MAX_QUERY).match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => word.length > 2);
  if (!words.length) return [];
  const match = sql`to_tsquery('english', ${words.map((word) => `${word}:*`).join(" | ")})`;
  const { rows } = await db.execute<{ title: string; href: string }>(sql`
    select a.title, '/docs/' || t.slug || '/' || a.slug as href
    from articles a join topics t on t.id = a.topic_id
    where a.status = 'published' and a.search @@ ${match}
    order by ts_rank(a.search, ${match}) desc, a.title
    limit 4
  `);
  return rows;
}

export type Article = { title: string; href: string; body: string };

/** Published guides and FAQs sharing any word with `query`, best first, for the chat assistant to answer from. */
export async function findContext(db: Executor, query: string, limit = 3): Promise<Article[]> {
  const words = [...new Set((query.slice(0, 600).match(/[\p{L}\p{N}]+/gu) ?? []).map((word) => word.toLowerCase()).filter((word) => word.length > 2))].slice(0, 20);
  if (!words.length) return [];
  const match = sql`to_tsquery('english', ${words.map((word) => `${word}:*`).join(" | ")})`;
  const { rows } = await db.execute<Article>(sql`
    select title, href, left(body, 2000) as body from (
      select a.title, '/docs/' || t.slug || '/' || a.slug as href, a.body, ts_rank(a.search, ${match}) as rank
      from articles a join topics t on t.id = a.topic_id
      where a.status = 'published' and a.search @@ ${match}
      union all
      select f.question, '/faq#faq-' || f.id, f.answer, ts_rank(f.search, ${match})
      from faqs f
      where f.status = 'published' and f.search @@ ${match}
    ) hits
    order by rank desc, title
    limit ${limit}
  `);
  return rows;
}
