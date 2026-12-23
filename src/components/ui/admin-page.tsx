import type { ComponentProps, ReactNode } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { sectionTitle } from "@/components/ui/styles";

type Props = ComponentProps<typeof PageHeader> & { children: ReactNode };

/** The frame of every team page except the inbox: one gutter, one header, and the whole width (no empty margins). */
export function AdminPage({ children, ...header }: Props) {
  return (
    <section className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
      <PageHeader {...header} />
      {children}
    </section>
  );
}

/** Shown while a team page loads, with the same gutter so nothing jumps. */
export function AdminLoading() {
  return <p role="status" className="late px-4 py-6 text-muted-foreground sm:px-6 lg:px-8">Loading…</p>;
}

/** The heading of a card in a team page: a title, an optional count and one action. */
export function CardHeader({ title, count, action }: { title: string; count?: number; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className={`flex items-baseline gap-2 ${sectionTitle}`}>
        {title}
        {count !== undefined && <span className="text-sm font-normal text-muted-foreground">{count}</span>}
      </h2>
      {action}
    </div>
  );
}
