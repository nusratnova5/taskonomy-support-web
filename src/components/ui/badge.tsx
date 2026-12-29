import type { ReactNode } from "react";

const TONE = {
  neutral: "bg-muted text-muted-foreground",
  brand: "bg-tint text-brand",
  solid: "bg-brand text-brand-foreground",
  warning: "border border-warning",
  danger: "border border-danger text-danger",
};

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof TONE; children: ReactNode }) {
  return <span className={`inline-block shrink-0 rounded-control px-2 py-1 text-xs font-medium ${TONE[tone]}`}>{children}</span>;
}
