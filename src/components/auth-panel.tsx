import type { ReactNode } from "react";

/** The centred box the account pages share. */
export function AuthPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-sm rounded-panel border border-border bg-surface p-6 sm:p-8">
      <h1 className="text-[1.875rem] leading-tight font-bold tracking-tight">{title}</h1>
      {children}
    </section>
  );
}
