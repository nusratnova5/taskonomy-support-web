import { sql, type SQL } from "drizzle-orm";
import { preview, START, STOP, type Piece } from "@/lib/search/preview";
import { asTitle, corrected, pagesFor, saysNothing, tsquery, wordsIn } from "@/lib/search/words";
import type { Database } from "./client";
import { searchLog } from "./schema";
import { onForum, shown } from "./scope";

export type Hit = { kind: "guide" | "faq" | "question" | "page"; title: string; href: string; topic: string; snippet: Piece[] };

const MAX_QUERY = 200;
/** With only some of the words found, the first few are worth showing. */
const LOOSE = 5;

/** Every word in the public guides and answers. Read only when a search found nothing. */
async function knownWords(db: Database): Promise<string[]> {
  const { rows } = await db.execute<{ word: string }>(sql`
    select word from ts_stat($$
      select to_tsvector('simple', title || ' ' || body) from articles where status = 'published'
      union all
      select to_tsvector('simple', question || ' ' || answer) from faqs where status = 'published'
    $$) where length(word) between 4 and 20 and word ~ '^[[:alpha:]]+$' order by ndoc desc, word
  `);
  return rows.map((row) => row.word);
}

/** Guides and answers with all the words; failing that, with typing mistakes put right; failing that, with any of the words. */
export async function searchContent(db: Database, query: string): Promise<Hit[]> {
  const typed = query.slice(0, MAX_QUERY);
  const words = wordsIn(typed);
  if (!words.length) return [];
  const pages = pagesFor(typed).map(({ title, href, topic, about }): Hit => ({ kind: "page", title, href, topic, snippet: [{ text: about, match: false }] }));
  let hits = await find(db, words, "&");
  // One or two letters are the start of a word, not a mistake.
  if (!hits.length && typed.trim().length > 3) {
    const fixed = corrected(words, await knownWords(db)) ?? words;
    if (fixed !== words) hits = await find(db, fixed, "&");
    if (!hits.length && fixed.length > 1 && !pages.length) hits = (await find(db, fixed, "|")).slice(0, LOOSE);
  }
  return [...pages, ...hits];
}

async function find(db: Database, words: string[], join: "&" | "|"): Promise<Hit[]> {
  const prefix = tsquery(words, join);
  // "add" is the start of "address", but whoever types it means "add". Whole words come first.
  const whole = sql`to_tsquery('english', ${tsquery(words, join, false)})`;
  const typed = asTitle(words);
  const stemmed = sql`to_tsquery('english', ${prefix})`;
  // Stemming loses half-typed words ("notifica"), so the words as typed count too.
  // numnode is 0 when only filler words were typed.
  const matches = (column: SQL, text: SQL) => sql`(${column} @@ ${stemmed}
    or (numnode(${stemmed}) > 0 and to_tsvector('simple', ${text}) @@ to_tsquery('simple', ${prefix})))`;
  // First the title that is what was typed, then titles with all of the words, then the rest by how well they match.
  const placed = (title: SQL, column: SQL) => sql`case
    when regexp_replace(lower(${title}), '[^[:alnum:]]+', ' ', 'g') ilike regexp_replace(lower(${typed}), '[^[:alnum:]]+', ' ', 'g') || '%' then 0
    when to_tsvector('english', ${title}) @@ ${whole} then 1
    when to_tsvector('english', ${title}) @@ ${stemmed} then 2
    when ${column} @@ ${whole} then 3 else 4 end`;
  const rank = (column: SQL) => sql`ts_rank(${column}, ${whole}) + ts_rank(${column}, ${stemmed}) / 100`;
  const options = `StartSel="${START}", StopSel="${STOP}", HighlightAll=true`;
  const { rows } = await db.execute<Omit<Hit, "snippet"> & { marked: string }>(sql`
    select kind, title, href, topic,
      -- Whole words are marked first, then the start of a word, then a half-typed word, which is found only as typed.
      case when position(${START} in wholes) > 0 then wholes
           when position(${START} in stems) > 0 then stems
           else ts_headline('simple', plain, to_tsquery('simple', ${prefix}), ${options}) end as marked
    from (
      select 'guide' as kind, a.title, '/docs/' || t.slug || '/' || a.slug as href,
             t.title as topic, a.body, ${rank(sql`a.search`)} as rank, ${placed(sql`a.title`, sql`a.search`)} as place
      from articles a join topics t on t.id = a.topic_id
      where a.status = 'published' and ${matches(sql`a.search`, sql`a.title || ' ' || a.body`)}
      union all
      select 'faq', f.question, '/faq#faq-' || f.id, t.title, f.answer, ${rank(sql`f.search`)}, ${placed(sql`f.question`, sql`f.search`)}
      from faqs f join topics t on t.id = f.topic_id
      where f.status = 'published' and ${matches(sql`f.search`, sql`f.question || ' ' || f.answer`)}
      union all
      -- Questions on the public forum: the subject and every message the public can read. Nothing private gets in.
      select 'question', tickets.subject, '/community/' || tickets.id, coalesce(qt.title, 'Community'), m.body, ${rank(sql`v.q`)}, ${placed(sql`tickets.subject`, sql`v.q`)}
      from tickets
      left join topics qt on qt.id = tickets.topic_id
      cross join lateral (
        select string_agg(ticket_messages.body, ' ' order by ticket_messages.id) as body
        from ticket_messages where ticket_messages.ticket_id = tickets.id and ${shown()}
      ) m
      cross join lateral (select to_tsvector('english', tickets.subject || ' ' || coalesce(m.body, '')) as q) v
      where ${onForum()} and m.body is not null and ${matches(sql`v.q`, sql`tickets.subject || ' ' || m.body`)}
      order by place, rank desc, title
      limit 20
    ) hits,
    -- Pictures, link addresses and Markdown marks are taken out. "#", "|" and line ends stay, for preview().
    lateral (select translate(regexp_replace(regexp_replace(body, ${"!\\[[^\\]]*\\]\\([^)]*\\)"}, '', 'g'),
      ${"\\]\\([^)]*\\)"}, '', 'g'), ${"*`[]<>_"}, '') as plain) text,
    lateral (select ts_headline('english', plain, ${whole}, ${options}) as wholes, ts_headline('english', plain, ${stemmed}, ${options}) as stems) marks
    order by place, rank desc, title
  `);
  return rows.map(({ marked, ...hit }) => ({ ...hit, snippet: preview(marked) }));
}

export async function logSearch(db: Database, query: string, results: number): Promise<void> {
  await db.insert(searchLog).values({ query: query.slice(0, MAX_QUERY), results });
}

/** Guides that may answer a new question. Only those that fit nearly as well as the best one: a poor guess is worse than none. */
export async function suggestGuides(db: Database, subject: string): Promise<{ title: string; href: string }[]> {
  const words = wordsIn(subject.slice(0, MAX_QUERY)).filter((word) => word.length > 2);
  if (saysNothing(words)) return [];
  const match = sql`to_tsquery('english', ${tsquery(words, "|", false)})`;
  const { rows } = await db.execute<{ title: string; href: string }>(sql`
    select title, href from (
      select a.title, '/docs/' || t.slug || '/' || a.slug as href, ts_rank(a.search, ${match}) as rank,
             max(ts_rank(a.search, ${match})) over () as best
      from articles a join topics t on t.id = a.topic_id
      where a.status = 'published' and a.search @@ ${match}
    ) found
    where rank >= best * 0.6
    order by rank desc, title
    limit 3
  `);
  return rows;
}
