import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** One line of a hairline-separated list; put it in an `<li>`. */
export function RowLink({ href, title, meta }: { href: string; title: ReactNode; meta?: ReactNode }) {
  return (
    <Link href={href} className="group -mx-3 flex items-center gap-3 rounded-field px-3 py-3 transition-colors duration-[120ms] hover:bg-tint">
      <span className="min-w-0 flex-1 break-words">
        <span className="font-medium">{title}</span>
        {meta && <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">{meta}</span>}
      </span>
      <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform duration-[120ms] group-hover:translate-x-1" />
    </Link>
  );
}
