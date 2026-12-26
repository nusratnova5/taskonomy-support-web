import Link from "next/link";
import type { ReactNode } from "react";
import { pageTitle } from "@/components/ui/styles";

type Props = {
  title: ReactNode;
  description?: ReactNode;
  crumbs?: { href: string; label: string }[];
  actions?: ReactNode;
  /** Added to the title, for a page that needs it larger. */
  titleClassName?: string;
  /** Added to the line under the title. */
  descriptionClassName?: string;
};

export function PageHeader({ title, description, crumbs, actions, titleClassName = "", descriptionClassName = "" }: Props) {
  return (
    <header className="mb-6">
      {crumbs && (
        <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap gap-2 text-sm text-muted-foreground">
          {crumbs.map((crumb, index) => (
            <span key={crumb.href} className="flex gap-2">
              {index > 0 && <span aria-hidden>/</span>}
              <Link href={crumb.href} className="hover:text-brand">{crumb.label}</Link>
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={`${pageTitle} ${titleClassName}`}>{title}</h1>
        {actions}
      </div>
      {description && <p className={`mt-2 text-muted-foreground ${descriptionClassName}`}>{description}</p>}
    </header>
  );
}
