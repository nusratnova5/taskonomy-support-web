import type { Metadata } from "next";
import Link from "next/link";
import { after, connection } from "next/server";
import { ResultRow } from "@/components/search/result-row";
import { SearchBox } from "@/components/search/search-box";
import { StillStuck } from "@/components/still-stuck";
import { PageHeader } from "@/components/ui/page-header";
import { getDb } from "@/db/client";
import { hit } from "@/db/rate-limit";
import { logSearch, searchContent } from "@/db/search";
import { readParams } from "@/lib/params";
import { visitorAddress } from "@/lib/visitor";

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const { q } = await searchParams;
  const asked = typeof q === "string" ? q.trim().slice(0, 60) : "";
  return { title: asked ? `Search: ${asked}` : "Search", robots: { index: false } };
}

// Rendered in full on the server, so results read without JavaScript.
export const instant = false;

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <section className="max-w-3xl">
      <PageHeader title="Search" />
      <Results searchParams={searchParams} />
      <StillStuck />
    </section>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  // Without this the component also runs while the page is pre-built, counting twice.
  await connection();
  const query = readParams(await searchParams).text("q").slice(0, 200);
  if (query && !(await hit(getDb(), `search:${await visitorAddress()}`, 60, 60_000))) {
    return (
      <>
        <SearchBox key={query} query={query} />
        <p role="status" className="mt-4">Too many searches in a short time. Wait a minute and try again.</p>
      </>
    );
  }
  const hits = await searchContent(getDb(), query);
  if (query) {
    after(() => logSearch(getDb(), query, hits.length).catch((error) => console.error("Search not logged", error)));
  }
  return (
    <>
      <SearchBox key={query} query={query} />
      <p role="status" className="mt-4 text-muted-foreground">
        {query && (hits.length ? `${hits.length} ${hits.length === 1 ? "result" : "results"}` : "We found nothing for that. Try other words, or ask our team below.")}
      </p>
      <ul className="mt-2 divide-y divide-border">
        {hits.map((hit) => (
          <li key={hit.href}>
            <Link href={hit.href} className="-mx-3 block rounded-field px-3 py-4 transition-colors duration-[120ms] hover:bg-tint">
              <ResultRow hit={hit} snippet />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
