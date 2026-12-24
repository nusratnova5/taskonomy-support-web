"use client";

import { useBrowserValue } from "@/components/use-browser-value";
import { ago } from "@/lib/tickets/display";

const exact = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** "2 hours ago". Resting the mouse on it shows the exact time, in the reader's own time zone. */
export function LocalTime({ iso }: { iso: string }) {
  const title = useBrowserValue<string | undefined>(() => exact(iso), () => undefined);
  return <time dateTime={iso} title={title} suppressHydrationWarning>{ago(new Date(iso), new Date())}</time>;
}
