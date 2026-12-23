import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { TopicIcon } from "@/components/topic-icon";

type Topic = { slug: string; title: string; guides: { slug: string; title: string }[] };
const PREVIEW = 3;

/** Every topic with its first guides. */
export function TopicGrid({ topics, heading: Heading, className = "" }: { topics: Topic[]; heading: "h2" | "h3"; className?: string }) {
  return (
    <ul className={`grid gap-x-10 gap-y-10 sm:grid-cols-2 ${className}`}>
      {topics.map((topic) => (
        <li key={topic.slug}>
          <Heading className="flex items-center gap-3 text-heading font-semibold">
            <TopicIcon slug={topic.slug} />
            <Link href={`/docs/${topic.slug}`} className="hover:text-brand">{topic.title}</Link>
          </Heading>
          <ul className="mt-3 border-t border-border pt-2">
            {topic.guides.slice(0, PREVIEW).map((guide) => (
              <li key={guide.slug}>
                <Link href={`/docs/${topic.slug}/${guide.slug}`} className="block py-1.5 text-muted-foreground transition-colors duration-[120ms] hover:text-brand">
                  {guide.title}
                </Link>
              </li>
            ))}
          </ul>
          {topic.guides.length > PREVIEW && (
            <Link href={`/docs/${topic.slug}`} className="group mt-1 inline-flex items-center gap-1 text-sm font-medium text-brand">
              All {topic.guides.length} guides
              <ArrowRight aria-hidden className="size-4 transition-transform duration-[120ms] group-hover:translate-x-1" />
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
