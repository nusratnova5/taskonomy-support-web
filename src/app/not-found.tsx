import { pageTitle } from "@/components/ui/styles";
import Link from "next/link";
import { SearchBox } from "@/components/search/search-box";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl py-10 text-center">
      <h1 className={pageTitle}>Page not found</h1>
      <p className="mt-2 mb-6 text-muted-foreground">Search for what you were looking for.</p>
      <SearchBox />
      <Link href="/" className={`${buttonClass("quiet")} mt-6`}>Back to support home</Link>
    </section>
  );
}
