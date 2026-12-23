import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLoading, AdminPage, CardHeader } from "@/components/ui/admin-page";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { RowLink } from "@/components/ui/row-link";
import { getDb } from "@/db/client";
import { articles, faqs } from "@/db/schema";
import { requirePage } from "@/lib/auth/session";
import { allTopics } from "./load";

export const metadata: Metadata = { title: "Content", robots: { index: false } };

export default function ContentPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  const { role } = await requirePage("content");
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
    <AdminPage title="Content" description="The guides, FAQs and topics shown in the support site.">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(20rem,1fr))] items-start gap-6">
        {groups.map((group) => (
          <Panel key={group.path} className="flex flex-col">
            <CardHeader
              title={group.name}
              count={group.items.length}
              action={
                <Link href={`/team/content/${group.path}/new`} className={buttonClass("secondary", false, "sm")}>
                  <Plus aria-hidden className="size-3.5" /> Add
                </Link>
              }
            />
            {group.items.length === 0 && <p className="text-sm text-muted-foreground">Nothing here yet.</p>}
            <ul className="divide-y divide-border">
              {group.items.map((item) => (
                <li key={item.id}>
                  <RowLink href={`/team/content/${group.path}/${item.id}`} title={item.title} meta={item.status === "draft" ? <Badge>Draft</Badge> : undefined} />
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </AdminPage>
  );
}
