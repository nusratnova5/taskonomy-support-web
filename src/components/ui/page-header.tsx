import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  title: ReactNode;
  description?: ReactNode;
  crumbs?: { href: string; label: string }[];
  actions?: ReactNode;
};

export function PageHeader({ title, description, crumbs, actions }: Props) {
  return (
    <header className="mb-8">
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
        <h1 className="min-w-0 text-[1.875rem] leading-tight font-bold tracking-tight text-balance break-words">{title}</h1>
        {actions}
      </div>
      {description && <p className="mt-2 text-muted-foreground">{description}</p>}
    </header>
  );
}
