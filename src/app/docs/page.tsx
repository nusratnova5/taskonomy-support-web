import type { Metadata } from "next";
import { connection } from "next/server";
import { BrowseDocs } from "@/components/docs/sidebar";
import { TopicGrid } from "@/components/topic-grid";
import { PageHeader } from "@/components/ui/page-header";
import { navTopics } from "@/lib/content/cached";

export const metadata: Metadata = { title: "Docs", description: "Guides for every part of Taskonomy." };

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

export default async function DocsPage() {
  await connection();
  const topics = await navTopics();
  return (
    <div className="min-w-0">
      <PageHeader title="Docs" />
      <BrowseDocs />
      <TopicGrid topics={topics} />
    </div>
  );
}
