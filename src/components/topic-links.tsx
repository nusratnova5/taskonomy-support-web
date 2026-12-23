import Link from "next/link";
import { TopicIcon } from "@/components/topic-icon";

type Topic = { slug: string; title: string; guides: unknown[] };

/** One short link per topic, for the home page. The guides themselves are listed on Docs. */
export function TopicLinks({ topics }: { topics: Topic[] }) {
  return (
    <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {topics.map((topic) => (
        <li key={topic.slug}>
          <Link href={`/docs/${topic.slug}`} className="flex items-center gap-3 rounded-panel border border-border p-4 transition-colors duration-[120ms] hover:bg-tint">
            <TopicIcon slug={topic.slug} />
            <div className="min-w-0">
              <h3 className="font-semibold">{topic.title}</h3>
              <p className="text-sm text-muted-foreground">{`${topic.guides.length} ${topic.guides.length === 1 ? "guide" : "guides"}`}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
