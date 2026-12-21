import { pageTitle, sectionTitle } from "@/components/ui/styles";
import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { articles, faqs } from "@/db/schema";
import { requireAgent } from "@/lib/auth/session";
import { allTopics } from "./load";

export const metadata: Metadata = { title: "Content", robots: { index: false } };

export default function ContentPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const { role } = await requireAgent();
  const db = getDb();
  const [topicList, guideList, faqList] = await Promise.all([
    allTopics(),
    db.select({ id: articles.id, title: articles.title, status: articles.status }).from(articles).orderBy(asc(articles.topicId), asc(articles.position)),
    db.select({ id: faqs.id, title: faqs.question, status: faqs.status }).from(faqs).orderBy(asc(faqs.topicId), asc(faqs.position)),
  ]);
  const groups = [
    { name: "Guides", path: "guides", items: guideList },
    { name: "FAQs", path: "faqs", items: faqList },
    ...(role === "admin"
      ? [{ name: "Topics", path: "topics", items: topicList.map((t) => ({ id: t.id, title: t.title, status: "" })) }]
      : []),
  ];
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className={pageTitle}>Content</h1>
      {groups.map((group) => (
        <div key={group.path} className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className={sectionTitle}>{group.name}</h2>
            <Link href={`/admin/content/${group.path}/new`} className="underline">Add new</Link>
          </div>
          <ul className="mt-2 divide-y divide-border">
            {group.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 py-2">
                <Link href={`/admin/content/${group.path}/${item.id}`} className="underline">{item.title}</Link>
                {item.status === "draft" && <span className="shrink-0 rounded bg-muted px-2 text-sm">Draft</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
