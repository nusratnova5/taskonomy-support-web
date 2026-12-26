import type { ReactNode } from "react";
import { SplitPage } from "@/components/split-page";

/** The page the account steps share, also used for a link that no longer works. */
export function AuthPanel({ title, children }: { title: string; children: ReactNode }) {
  return <SplitPage title={title}>{children}</SplitPage>;
}
