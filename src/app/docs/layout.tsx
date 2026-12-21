import { connection } from "next/server";
import { Sidebar } from "@/components/docs/sidebar";
import { navTopics } from "@/lib/content/cached";

// Sent whole, so a missing guide still answers 404 and pages read without JavaScript.
export const instant = false;

export default async function DocsLayout({ children }: LayoutProps<"/docs">) {
  // Read for each visit (from cache), so the site builds without a database.
  await connection();
  const topics = await navTopics();
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
      <Sidebar topics={topics} />
      {children}
    </div>
  );
}
