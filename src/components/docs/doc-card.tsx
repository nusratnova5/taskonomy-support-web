import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cardLink } from "@/components/ui/styles";

/** The tile on the left of a card's top row: the same size for a step number, a topic icon and a guide. */
export const tile = "flex size-9 shrink-0 items-center justify-center";

/**
 * The one card of the docs: a mark at the top, a title, a line about it and a green line at the foot. Steps, topics and
 * guides all use it, so they read as one family. `compact` drops the line about it on a phone, so a long list stays short.
 */
export function DocCard({ href, badge, title, about, foot, compact = false }: { href: string; badge: ReactNode; title: string; about?: string; foot: string; compact?: boolean }) {
  return (
    <Link href={href} className={`${cardLink} group flex h-full flex-col gap-3 p-4 hover:border-brand sm:p-5`}>
      <span className="flex items-center justify-between">
        {badge}
        <ArrowRight aria-hidden className="size-4 text-brand opacity-0 transition-[opacity,translate] duration-[120ms] group-hover:translate-x-1 group-hover:opacity-100 max-sm:hidden" />
      </span>
      <span className="font-semibold break-words transition-colors duration-[120ms] group-hover:text-brand">{title}</span>
      {about && <span className={`line-clamp-3 text-sm text-muted-foreground ${compact ? "max-sm:hidden" : ""}`}>{about}</span>}
      <span className="mt-auto pt-1 text-sm font-medium text-brand">{foot}</span>
    </Link>
  );
}
