import Link from "next/link";
import { TopicIcon } from "@/components/topic-icon";
import { cardLink } from "@/components/ui/styles";
import { aboutTopic } from "@/lib/content/topics";

type Topic = { slug: string; title: string; guides: unknown[] };

/** One topic: its icon, name and a line about it. `as` is the level of its name, one below the heading above it.  */
export function TopicCard({ topic, as: Name = "h3" }: { topic: Topic; as?: "h3" | "h4" }) {
  return (
    <Link href={`/docs/${topic.slug}`} className={`${cardLink} flex h-full items-start gap-3 p-4 sm:gap-4 sm:p-5`}>
      <TopicIcon slug={topic.slug} />
      <div className="min-w-0 space-y-1">
        <Name className="font-semibold break-words">{topic.title}</Name>
        <p className="text-sm text-muted-foreground">{aboutTopic(topic.slug) ?? `${topic.guides.length} ${topic.guides.length === 1 ? "guide" : "guides"}`}</p>
      </div>
    </Link>
  );
}

/** One short link per topic, for the home page. The guides themselves are listed on Guides. One column on phones, so the line about each topic fits. */
export function TopicLinks({ topics }: { topics: Topic[] }) {
  return (
    <ul className="mt-6 grid auto-rows-fr gap-2 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
      {topics.map((topic) => (
        <li key={topic.slug}>
          <TopicCard topic={topic} />
        </li>
      ))}
    </ul>
  );
}
