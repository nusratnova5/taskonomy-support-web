import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** One line of a hairline-separated list; put it in an `<li>`. */
export function RowLink({ href, title, meta, unread = false, arrow = true, tint = true }: { href: string; title: ReactNode; meta?: ReactNode; unread?: boolean; arrow?: boolean; /** Off when the row around it shows the hover tint. */ tint?: boolean }) {
  return (
    <Link href={href} className={`group -mx-3 flex items-center gap-3 rounded-field px-3 py-3 transition-colors duration-[120ms] ${tint ? "hover:bg-tint" : ""}`}>
      <span className="min-w-0 flex-1 break-words">
        {unread && <span aria-hidden className="mr-2 inline-block size-2 rounded-full bg-brand align-middle" />}
        <span className={unread ? "font-semibold" : "font-medium"}>{title}</span>
        {meta && <span className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">{meta}</span>}
      </span>
      {arrow && <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform duration-[120ms] group-hover:translate-x-1" />}
    </Link>
  );
}
