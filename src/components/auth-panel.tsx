import type { ComponentProps } from "react";
import { SplitPage } from "@/components/split-page";

/** The page the account steps share, also used for a link that no longer works. */
export function AuthPanel(props: ComponentProps<typeof SplitPage>) {
  return <SplitPage {...props} />;
}
