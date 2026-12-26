import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pager } from "@/components/docs/pager";
import { DocLayout } from "@/components/docs/doc-layout";
import { Markdown } from "@/components/markdown";
import { StillStuck } from "@/components/still-stuck";
import { DocHeader } from "@/components/docs/doc-header";
import { RowLink } from "@/components/ui/row-link";
import { sectionGap } from "@/components/ui/styles";
import { article as getArticle, navTopics } from "@/lib/content/cached";
import { day } from "@/lib/dates";
import { headings } from "@/lib/content/headings";
import { buttonClass } from "@/components/ui/button";
import { APP_URL, siteUrl } from "@/lib/site";
import { intro } from "@/lib/content/intro";
import { SEE_ALSO } from "@/lib/content/see-also";
import { Rating } from "./rating";

type Props = PageProps<"/docs/[topic]/[guide]">;

const load = async (params: Props["params"]) => {
  const { topic, guide } = await params;
  return getArticle(topic, guide);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await load(params);
  if (!article) return { title: "Not found" };
  // The first paragraph of text, so a table or a list of steps never lands in the search result.
  return { title: article.title, description: intro(article.body, 155) || undefined };
}

// Rendered in full on the server, so it reads without JavaScript. proxy.ts answers 404 for a missing page.
export const instant = false;

export default async function GuidePage({ params }: Pick<Props, "params">) {
  const article = await load(params);
  if (!article) notFound();
  const contents = headings(article.body);
  // About 200 words a minute, and never less than one.
  const minutes = Math.max(1, Math.round(article.body.split(/\s+/).length / 200));
  // Every guide in menu order, to find the one either side of this.
  const order = (await navTopics()).flatMap((topic) => topic.guides.map((guide) => ({ href: `/docs/${topic.slug}/${guide.slug}`, title: guide.title })));
  const here = `/docs/${article.topic.slug}/${(await params).guide}`;
  const at = order.findIndex((stop) => stop.href === here);
  const previous = at >= 0 ? order[at - 1] : undefined;
  const next = at >= 0 ? order[at + 1] : undefined;
  // The guides before and after are already linked at the end, and some are linked in the text, so "related" shows only others.
  // The ones in the same topic come first, then the hand-picked ones from other topics.
  const titles = new Map(order.map((stop) => [stop.href, stop.title]));
  const same = article.related.map((guide) => ({ href: `/docs/${article.topic.slug}/${guide.slug}`, title: guide.title }));
  const elsewhere = (SEE_ALSO[`${article.topic.slug}/${(await params).guide}`] ?? []).flatMap((address) => {
    const href = `/docs/${address}`;
    const title = titles.get(href);
    return title ? [{ href, title }] : [];
  });
  const seen = new Set<string>();
  const related = [...same, ...elsewhere]
    .filter(({ href }) => {
      if (href === previous?.href || href === next?.href || article.body.includes(`](${href})`) || seen.has(href)) return false;
      seen.add(href);
      return true;
    })
    .slice(0, 3);

  // For search results: Docs, then the topic, then this guide.
  const trail = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: "Docs", path: "/docs" },
      { name: article.topic.title, path: `/docs/${article.topic.slug}` },
      { name: article.title, path: here },
    ].map((crumb, index) => ({ "@type": "ListItem", position: index + 1, name: crumb.name, item: `${siteUrl()}${crumb.path}` })),
  };
  return (
    <DocLayout
      contents={contents}
      ratedArticle={article.id}
      header={
        <DocHeader
          title={article.title}
          meta={
            <>
              <span className="rounded-full bg-tint px-2.5 py-0.5 text-xs font-medium text-brand">{article.topic.title}</span>
              <span>Updated {day(article.updatedAt)}</span>
              <span>{minutes} min read</span>
            </>
          }
          action={
            <Link href={APP_URL} target="_blank" rel="noopener noreferrer" className={`${buttonClass()} w-full text-base sm:w-auto`}>
              Open Taskonomy <ExternalLink aria-hidden className="size-4" />
              <span className="sr-only">(opens in a new tab)</span>
            </Link>
          }
          crumbs={[
            { href: "/docs", label: "Docs" },
            { href: `/docs/${article.topic.slug}`, label: article.topic.title },
          ]}
        />
      }
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(trail).replace(/</g, "\\u003c") }} />
      <Markdown source={article.body} />
      <Rating key={article.id} articleId={article.id} />
      {related.length > 0 && (
        <section aria-labelledby="related" className={sectionGap}>
          <h2 id="related" className="mb-2 px-3 font-semibold">Related guides</h2>
          {/* The hover highlight stays between the lines, and the heading lines up with the titles. */}
          <ul className="divide-y divide-border border-y border-border [&_a]:mx-0">
            {related.map((guide) => (
              <li key={guide.href}>
                <RowLink href={guide.href} title={guide.title} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <StillStuck />
      <Pager previous={previous} next={next} />
    </DocLayout>
  );
}
