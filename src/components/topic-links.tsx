import Link from "next/link";
import { TopicIcon } from "@/components/topic-icon";
import { cardLink } from "@/components/ui/styles";
import { aboutTopic } from "@/lib/content/topics";

type Topic = { slug: string; title: string; guides: unknown[] };

/** One topic: its icon, name and a line about it. `as` is the level of its name, one below the heading above it. Smaller on phones. */
export function TopicCard({ topic, as: Name = "h3" }: { topic: Topic; as?: "h3" | "h4" }) {
  return (
    <Link href={`/docs/${topic.slug}`} className={`${cardLink} flex h-full items-center gap-2 p-2 sm:gap-3 sm:p-4`}>
      <TopicIcon slug={topic.slug} />
      <div className="min-w-0">
        <Name className="text-sm font-semibold break-words sm:text-base">{topic.title}</Name>
        <p className="text-sm text-muted-foreground max-sm:hidden">{aboutTopic(topic.slug) ?? `${topic.guides.length} ${topic.guides.length === 1 ? "guide" : "guides"}`}</p>
      </div>
    </Link>
  );
}

/** One short link per topic, for the home page. The guides themselves are listed on Guides. Side by side on phones. */
export function TopicLinks({ topics }: { topics: Topic[] }) {
  return (
    <ul className="mt-4 grid gap-2 min-[22rem]:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      {topics.map((topic) => (
        <li key={topic.slug}>
          <TopicCard topic={topic} />
        </li>
      ))}
    </ul>
  );
}
