import Link from "next/link";
import { TopicIcon } from "@/components/topic-icon";
import { aboutTopic } from "@/lib/content/topics";

type Topic = { slug: string; title: string; guides: unknown[] };

/** One short link per topic, for the home page. The guides themselves are listed on Guides. Smaller and side by side on phones. */
export function TopicLinks({ topics }: { topics: Topic[] }) {
  return (
    <ul className="mt-4 grid gap-2 min-[22rem]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      {topics.map((topic) => (
        <li key={topic.slug}>
          <Link href={`/docs/${topic.slug}`} className="flex h-full items-center gap-2 rounded-panel border border-border p-2 sm:gap-3 sm:p-4 transition-colors duration-[120ms] hover:bg-tint">
            <TopicIcon slug={topic.slug} />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold break-words sm:text-base">{topic.title}</h3>
              <p className="text-sm text-muted-foreground max-sm:hidden">{aboutTopic(topic.slug) ?? `${topic.guides.length} ${topic.guides.length === 1 ? "guide" : "guides"}`}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
