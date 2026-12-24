import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { NavLink } from "@/components/nav-link";
import { TopicIcon } from "@/components/topic-icon";
import { navTopics } from "@/lib/content/cached";
import { TopicsDropdown } from "./topics-dropdown";

const row = "flex items-center rounded-field transition-colors duration-[120ms] hover:bg-tint";

/** Every topic, one click away from any page. A plain link when they cannot be read. */
export async function Topics() {
  // Read for each visit (from cache), so the site builds without a database.
  await connection();
  const topics = await navTopics().catch((error) => {
    console.error("The topics for the header could not be read", error);
    return [];
  });
  if (!topics.length) return <NavLink href="/docs">Guides</NavLink>;
  return (
    <TopicsDropdown>
      <ul className="grid grid-cols-2 gap-1">
        {topics.map((topic) => (
          <li key={topic.slug}>
            <Link href={`/docs/${topic.slug}`} className={`${row} gap-3 p-2 font-medium`}>
              <TopicIcon slug={topic.slug} />
              {topic.title}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-2 border-t border-border pt-2">
        <Link href="/docs" className={`${row} gap-1 px-3 py-2 font-medium text-brand`}>
          See all guides
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </TopicsDropdown>
  );
}
