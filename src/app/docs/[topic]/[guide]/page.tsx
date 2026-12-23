import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrowseDocs } from "@/components/docs/sidebar";
import { Toc } from "@/components/docs/toc";
import { Markdown } from "@/components/markdown";
import { PageHeader } from "@/components/ui/page-header";
import { RowLink } from "@/components/ui/row-link";
import { sectionGap } from "@/components/ui/styles";
import { article as getArticle } from "@/lib/content/cached";
import { day } from "@/lib/dates";
import { headings } from "@/lib/content/headings";
import { clip } from "@/lib/text";
import { Rating } from "./rating";

type Props = PageProps<"/docs/[topic]/[guide]">;

const load = async (params: Props["params"]) => {
  const { topic, guide } = await params;
  return getArticle(topic, guide);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await load(params);
  if (!article) return { title: "Not found" };
  return { title: article.title, description: clip(article.body.replace(/!\[[^\]]*\]\([^)]*\)|[#*_`>\[\]]/g, ""), 155) };
}

// Rendered in full on the server, so it reads without JavaScript. proxy.ts answers 404 for a missing page.
export const instant = false;

export default async function GuidePage({ params }: Pick<Props, "params">) {
  const article = await load(params);
  if (!article) notFound();
  const contents = headings(article.body);
  return (
    // On wide screens the contents list sits beside both rows; the second row takes any height it has to spare.
    <article className="grid min-w-0 items-start xl:grid-cols-[minmax(0,1fr)_14rem] xl:grid-rows-[auto_1fr] xl:gap-x-12">
      <div className="min-w-0">
        <PageHeader
          title={article.title}
          crumbs={[
            { href: "/docs", label: "Docs" },
            { href: `/docs/${article.topic.slug}`, label: article.topic.title },
          ]}
          description={
            <span className="text-sm">
              Last updated{" "}
              {day(article.updatedAt)}
            </span>
          }
        />
        <BrowseDocs />
      </div>
      {contents.length > 1 && (
        <div className="mb-8 xl:sticky xl:top-22 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:mb-0">
          <Toc items={contents} />
        </div>
      )}
      <div className="min-w-0 xl:col-start-1">
        <Markdown source={article.body} />
        <Rating key={article.id} articleId={article.id} />
        {article.related.length > 0 && (
          <section aria-labelledby="related" className={sectionGap}>
            <h2 id="related" className="mb-2 font-semibold">Related guides</h2>
            <ul className="divide-y divide-border border-y border-border">
              {article.related.map((guide) => (
                <li key={guide.slug}>
                  <RowLink href={`/docs/${article.topic.slug}/${guide.slug}`} title={guide.title} />
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className={`${sectionGap} text-muted-foreground`}>
          Not solved? <Link href="/tickets/new" className="text-brand underline">New ticket</Link>
        </p>
      </div>
    </article>
  );
}
