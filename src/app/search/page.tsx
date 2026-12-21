import type { Metadata } from "next";
import Link from "next/link";
import { after, connection } from "next/server";
import { Suspense } from "react";
import { SearchForm } from "@/components/search-form";
import { getDb } from "@/db/client";
import { hit } from "@/db/rate-limit";
import { logSearch, searchContent } from "@/db/search";
import { visitorAddress } from "@/lib/visitor";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-bold">Search</h1>
      <Suspense fallback={<p>Searching…</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  // Without this the component also runs while the page is pre-built, counting twice.
  await connection();
  const { q } = await searchParams;
  const query = (typeof q === "string" ? q : "").trim().slice(0, 200);
  if (query && !(await hit(getDb(), `search:${await visitorAddress()}`, 60, 60_000))) {
    return (
      <>
        <SearchForm query={query} />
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
      <SearchForm query={query} />
      <p role="status" className="mt-4 text-muted-foreground">
        {query && (hits.length ? `${hits.length} ${hits.length === 1 ? "result" : "results"}` : "Nothing found. Try fewer or different words.")}
      </p>
      <ul className="mt-2 divide-y divide-border">
        {hits.map((hit) => (
          <li key={hit.href} className="py-3">
            <Link href={hit.href} className="underline">{hit.title}</Link>
            <span className="ml-2 text-sm text-muted-foreground">{hit.kind === "faq" ? "FAQ" : "Guide"}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
