import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
  return { title: article.title, description: clip(article.body.replace(/[#*_`>\[\]]/g, ""), 155) };
}

// Rendered in full on the server, so it reads without JavaScript. proxy.ts answers 404 for a missing page.
export const instant = false;

export default async function GuidePage({ params }: Pick<Props, "params">) {
  const article = await load(params);
  if (!article) notFound();
  const contents = headings(article.body);
  return (
    <article className="grid min-w-0 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-12">
      {contents.length > 1 && (
        <div className="xl:sticky xl:top-6 xl:order-2">
          <Toc items={contents} />
        </div>
      )}
      <div className="min-w-0">
        <PageHeader
          title={article.title}
          crumbs={[
            { href: "/", label: "Support" },
            { href: `/docs/${article.topic.slug}`, label: article.topic.title },
          ]}
          description={
            <span className="text-sm">
              Last updated{" "}
              {day(article.updatedAt)}
            </span>
          }
        />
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
          Not solved? <Link href="/tickets/new" className="text-brand underline">Open a ticket</Link>
        </p>
      </div>
    </article>
  );
}
