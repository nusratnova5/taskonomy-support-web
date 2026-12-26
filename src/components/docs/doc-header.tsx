import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { pageTitle } from "@/components/ui/styles";

/** The title of every docs page, so the landing page and the guides never differ. */
export const DOC_TITLE = pageTitle;

/** The line under the title. */
export const DOC_LEAD = "max-w-3xl text-lg text-muted-foreground";

/** The top of a docs page: the way here as a breadcrumb, a large title, and the opening line. */
export function DocHeader({ title, description, crumbs, meta, action }: { title: ReactNode; description?: ReactNode; crumbs?: { href: string; label: string }[]; meta?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-6">
      {crumbs && (
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          {crumbs.map((crumb) => (
            <span key={crumb.href} className="flex items-center gap-1.5">
              <Link href={crumb.href} className="-my-2.5 truncate py-2.5 transition-opacity hover:opacity-80">{crumb.label}</Link>
              <ChevronRight aria-hidden className="size-3.5 shrink-0" />
            </span>
          ))}
          <span aria-current="page" className="truncate font-medium text-foreground">{title}</span>
        </nav>
      )}
      <h1 className={DOC_TITLE}>{title}</h1>
      {(meta || action) && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-3 text-sm text-muted-foreground">
          {meta}
          {action && <div className="w-full sm:ml-auto sm:w-auto">{action}</div>}
        </div>
      )}
      {description && <p className={`mt-3 ${DOC_LEAD}`}>{description}</p>}
    </header>
  );
}
