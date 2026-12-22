"use client";

import { useSyncExternalStore } from "react";

const format = (iso: string, timeZone?: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone, timeZoneName: "short" });

const never = () => () => {};

/** Drawn in UTC by the server, then in the reader's own time zone once the page is in the browser. */
export function LocalTime({ iso }: { iso: string }) {
  const text = useSyncExternalStore(never, () => format(iso), () => format(iso, "UTC"));
  return <time dateTime={iso} suppressHydrationWarning>{text}</time>;
}
