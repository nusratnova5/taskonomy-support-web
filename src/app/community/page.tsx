import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ForumList } from "@/components/forum/card";
import { ForumFilters } from "@/components/forum/filters";
import { buttonClass } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { getDb } from "@/db/client";
import { listForum } from "@/db/forum";
import { hit } from "@/db/rate-limit";
import { listTopics } from "@/db/topics";
import { forumHref, parseForum } from "@/lib/forum/query";
import { visitorAddress } from "@/lib/visitor";

const LEAD = "Questions from Taskonomy customers, answered by our team and each other. Everyone can read them.";

export async function generateMetadata({ searchParams }: PageProps<"/community">): Promise<Metadata> {
  // One address for search engines: the filtered lists repeat the same tickets.
  const plain = forumHref(parseForum(await searchParams)) === "/community";
  return { title: "Community", description: LEAD, ...(!plain && { robots: { index: false } }) };
}

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default function CommunityPage({ searchParams }: PageProps<"/community">) {
  return (
    <section>
      <PageHeader title="Community" description={LEAD} actions={<Link href="/tickets/new?visibility=public" className={buttonClass()}>Ask the community</Link>} />
      <List searchParams={searchParams} />
    </section>
  );
}

async function List({ searchParams }: Pick<PageProps<"/community">, "searchParams">) {
  await connection();
  const query = parseForum(await searchParams);
  const db = getDb();
  const [topicList, allowed] = await Promise.all([
    listTopics(db),
    // The same allowance as the site search: both look through a lot of text.
    query.q ? visitorAddress().then((address) => hit(db, `search:${address}`, 60, 60_000)) : true,
  ]);
  const { rows, more } = allowed ? await listForum(db, query) : { rows: [], more: false };
  const filtered = Boolean(query.q || query.topicId || query.status);
  const empty = !allowed ? "Too many searches in a short time. Wait a minute and try again."
    : filtered ? "Nothing matches. Try fewer words or another status."
    : "No public questions yet.";
  return (
    <ForumFilters query={query} topics={topicList}>
      {/* The results change without a page load, so say so. */}
      <p role="status" className={rows.length ? "sr-only" : "py-12 text-center text-muted-foreground"}>
        {rows.length ? `${rows.length}${more ? " or more" : ""} ${rows.length === 1 ? "question" : "questions"}` : empty}
      </p>
      {rows.length > 0 && <ForumList rows={rows} now={new Date()} />}
      {more && (
        <div className="mt-6 text-center">
          <Link href={forumHref({ ...query, page: query.page + 1 })} scroll={false} className={buttonClass("secondary")}>Load more</Link>
        </div>
      )}
    </ForumFilters>
  );
}
