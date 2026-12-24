/** The numbers on the team's Reports page. */
import { sql } from "drizzle-orm";
import type { Database } from "./client";

/** Fewer answered tickets than this say little about the next one. */
const ENOUGH_ANSWERS = 5;

/** The time within which three in four recent questions got a first answer, in words to promise with. Null while there are too few to go by. */
export async function usualReply(db: Database): Promise<string | null> {
  const { rows } = await db.execute<{ hours: number | null; answered: number }>(sql`
    select percentile_cont(0.75) within group (order by hours)::float as hours, count(*)::int as answered
    from (
      select extract(epoch from min(m.created_at) - t.created_at) / 3600 as hours
      from tickets t join ticket_messages m on m.ticket_id = t.id and m.author_kind = 'agent' and not m.internal
      where t.created_at > now() - interval '90 days'
      group by t.id, t.created_at
    ) first_replies
  `);
  const { hours, answered } = rows[0];
  if (hours === null || answered < ENOUGH_ANSWERS) return null;
  if (hours <= 1) return "an hour";
  if (hours <= 24) return hours <= 12 ? `${Math.ceil(hours)} hours` : "a day";
  return `${Math.ceil(hours / 24)} days`;
}

type Totals = { created: number; open: number; first_reply: number | null; solve: number | null; rating: number | null; ratings: number };

export async function report(db: Database, days: number) {
  const since = sql`now() - make_interval(days => ${days})`;
  const [totals, noResults, guides, comments] = await Promise.all([
    // Medians, so one very old ticket does not distort the picture.
    db.execute<Totals>(sql`
      with recent as (select * from tickets where created_at > ${since}),
      first_replies as (
        select extract(epoch from min(m.created_at) - r.created_at) / 3600 as hours
        from recent r join ticket_messages m on m.ticket_id = r.id and m.author_kind = 'agent' and not m.internal
        group by r.id, r.created_at
      )
      select
        (select count(*) from recent)::int as created,
        (select count(*) from tickets where status = 'open')::int as open,
        (select percentile_cont(0.5) within group (order by hours) from first_replies)::float as first_reply,
        (select percentile_cont(0.5) within group (order by extract(epoch from solved_at - created_at) / 3600)
           from recent where solved_at is not null)::float as solve,
        (select avg(rating) from recent)::float as rating,
        (select count(rating) from recent)::int as ratings
    `),
    db.execute<{ query: string; times: number }>(sql`
      select lower(trim(query)) as query, count(*)::int as times
      from search_log where results = 0 and created_at > ${since}
      group by 1 order by times desc, query limit 20
    `),
    db.execute<{ id: number; title: string; helpful: number; unhelpful: number }>(sql`
      select a.id, a.title,
             count(*) filter (where r.helpful)::int as helpful,
             count(*) filter (where not r.helpful)::int as unhelpful
      from article_ratings r join articles a on a.id = r.article_id
      where r.created_at > ${since}
      group by a.id order by unhelpful desc, helpful desc limit 20
    `),
    db.execute<{ id: number; guide: number; title: string; comment: string }>(sql`
      select r.id, a.id as guide, a.title, r.comment
      from article_ratings r join articles a on a.id = r.article_id
      where r.comment is not null and r.created_at > ${since}
      order by r.created_at desc, r.id desc limit 20
    `),
  ]);
  const t = totals.rows[0];
  return {
    created: t.created,
    open: t.open,
    firstReplyHours: t.first_reply,
    solveHours: t.solve,
    rating: t.rating,
    ratings: t.ratings,
    noResults: noResults.rows,
    guides: guides.rows,
    comments: comments.rows,
  };
}
