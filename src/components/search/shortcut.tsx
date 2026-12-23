"use client";

import { useBrowserValue } from "@/components/use-browser-value";
import { isMac } from "@/lib/search/box";

/** The keys that open search on this computer. Empty until the browser says which. */
export function Shortcut({ className = "" }: { className?: string }) {
  const label = useBrowserValue(() => (isMac() ? "⌘ K" : "Ctrl K"), () => "");
  return label ? <kbd aria-hidden className={`rounded-control font-sans text-xs whitespace-nowrap text-muted-foreground ${className}`}>{label}</kbd> : null;
}
