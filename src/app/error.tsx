"use client";

import Link from "next/link";
import { pageTitle } from "@/components/ui/styles";
import { SearchBox } from "@/components/search/search-box";
import { buttonClass } from "@/components/ui/button";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <section className="mx-auto max-w-xl py-10 text-center">
      <h1 className={pageTitle}>Something went wrong</h1>
      <p className="mt-2 text-muted-foreground">
        Please try again. If it keeps happening, email info@taskonomy.app.
      </p>
      <button type="button" onClick={() => retry()} className={`${buttonClass("secondary")} my-6`}>
        Try again
      </button>
      <SearchBox />
      <Link href="/" className={`${buttonClass("quiet")} mt-6`}>Back to support home</Link>
    </section>
  );
}
