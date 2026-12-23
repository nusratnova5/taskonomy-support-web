import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ForumCard } from "@/components/forum/card";
import { ForumFilters } from "@/components/forum/filters";
import { buttonClass } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { getDb } from "@/db/client";
import { listForum } from "@/db/forum";
import { hit } from "@/db/rate-limit";
import { topics } from "@/db/schema";
import { forumHref, parseForum } from "@/lib/forum/query";
import { visitorAddress } from "@/lib/visitor";

const LEAD = "Questions from Taskonomy customers, answered by the team and each other.";

export async function generateMetadata({ searchParams }: PageProps<"/forum">): Promise<Metadata> {
  // One address for search engines: the filtered lists repeat the same tickets.
  const plain = forumHref(parseForum(await searchParams)) === "/forum";
  return { title: "Forum", description: LEAD, ...(!plain && { robots: { index: false } }) };
}

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default function ForumPage({ searchParams }: PageProps<"/forum">) {
  return (
    <section className="mx-auto max-w-3xl">
      <PageHeader title="Forum" description={LEAD} actions={<Link href="/tickets/new" className={buttonClass()}>New ticket</Link>} />
      <List searchParams={searchParams} />
    </section>
  );
}

async function List({ searchParams }: Pick<PageProps<"/forum">, "searchParams">) {
  await connection();
  const query = parseForum(await searchParams);
  const db = getDb();
  const [topicList, allowed] = await Promise.all([
    db.select({ id: topics.id, title: topics.title }).from(topics).orderBy(asc(topics.position)),
    // The same allowance as the site search: both look through a lot of text.
    query.q ? visitorAddress().then((address) => hit(db, `search:${address}`, 60, 60_000)) : true,
  ]);
  const filters = <ForumFilters key={forumHref(query)} query={query} topics={topicList} />;
  if (!allowed) {
    return (
      <>
        {filters}
        <p role="status" className="mt-6">Too many searches in a short time. Wait a minute and try again.</p>
      </>
    );
  }
  const { rows, more } = await listForum(db, query);
  const filtered = Boolean(query.q || query.topicId || query.status);
  const now = new Date();
  return (
    <>
      {filters}
      {rows.length === 0 && (
        <p role="status" className="mt-6 text-muted-foreground">
          {filtered ? <>Nothing matches. <Link href="/forum" className="text-brand underline">Clear the filters</Link> to see more.</> : "No public tickets yet."}
        </p>
      )}
      <ul className="mt-4 space-y-3 empty:hidden">
        {rows.map((row) => <li key={row.id}><ForumCard row={row} now={now} /></li>)}
      </ul>
      {more && (
        <div className="mt-6 text-center">
          <Link href={forumHref({ ...query, page: query.page + 1 })} scroll={false} className={buttonClass("secondary")}>Load more</Link>
        </div>
      )}
    </>
  );
}
