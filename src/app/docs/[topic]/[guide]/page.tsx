import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { article as getArticle } from "@/lib/content/cached";
import { headings } from "@/lib/content/headings";
import { Rating } from "./rating";

type Props = PageProps<"/docs/[topic]/[guide]">;

const load = async (params: Props["params"]) => {
  const { topic, guide } = await params;
  return getArticle(topic, guide);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await load(params);
  if (!article) return { title: "Not found" };
  return { title: article.title, description: article.body.replace(/[#*_`>\[\]]/g, "").slice(0, 155) };
}

export default function GuidePage({ params }: Props) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Guide params={params} />
    </Suspense>
  );
}

async function Guide({ params }: Pick<Props, "params">) {
  const article = await load(params);
  if (!article) notFound();
  const contents = headings(article.body);
  return (
    <article className="mx-auto max-w-2xl">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/" className="underline">Support</Link>
        {" / "}
        <Link href={`/docs/${article.topic.slug}`} className="underline">{article.topic.title}</Link>
      </nav>
      <h1 className="mt-2 text-2xl font-bold text-balance">{article.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Last updated{" "}
        {article.updatedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
      </p>
      {contents.length > 1 && (
        <nav aria-label="Contents" className="mt-6 rounded-lg border border-border p-4">
          <ul className="space-y-1">
            {contents.map((heading) => (
              <li key={heading.id}>
                <a href={`#${heading.id}`} className="underline">{heading.text}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="mt-6">
        <Markdown source={article.body} />
      </div>
      <Rating key={article.id} articleId={article.id} />
      {article.related.length > 0 && (
        <section aria-labelledby="related" className="mt-10">
          <h2 id="related" className="font-semibold">Related guides</h2>
          <ul className="mt-2 space-y-1">
            {article.related.map((guide) => (
              <li key={guide.slug}>
                <Link href={`/docs/${article.topic.slug}/${guide.slug}`} className="underline">{guide.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
