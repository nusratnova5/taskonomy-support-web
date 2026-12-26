import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** The top of a docs page: the way here as a breadcrumb, a large title, and the opening line. */
export function DocHeader({ title, description, crumbs }: { title: ReactNode; description?: ReactNode; crumbs?: { href: string; label: string }[] }) {
  return (
    <header className="mb-8">
      {crumbs && (
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          {crumbs.map((crumb) => (
            <span key={crumb.href} className="flex items-center gap-1.5">
              <Link href={crumb.href} className="truncate transition-opacity hover:opacity-80">{crumb.label}</Link>
              <ChevronRight aria-hidden className="size-3.5 shrink-0" />
            </span>
          ))}
          <span aria-current="page" className="truncate font-medium text-foreground">{title}</span>
        </nav>
      )}
      <h1 className="text-[2.5rem] leading-[1.2] font-[450] tracking-[-0.05em] text-balance break-words">{title}</h1>
      {description && <p className="mt-12 leading-7">{description}</p>}
    </header>
  );
}
