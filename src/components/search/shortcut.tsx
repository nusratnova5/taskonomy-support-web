"use client";

import { useBrowserValue } from "@/components/use-browser-value";

/** The keys that open search on this computer. Empty until the browser says which. */
export function Shortcut({ className = "" }: { className?: string }) {
  const label = useBrowserValue(() => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K"), () => "");
  return label ? <kbd aria-hidden className={`rounded-control font-sans text-xs whitespace-nowrap text-muted-foreground ${className}`}>{label}</kbd> : null;
}
