const FALLBACK = "/tickets";
const BASE = "http://site.invalid";

/** Only ever returns a path on this site. */
export function safeNext(value: string | null | undefined): string {
  if (!value?.startsWith("/")) return FALLBACK;
  const url = new URL(value, BASE);
  if (url.origin !== BASE || url.pathname.startsWith("//") || value.includes("\\")) return FALLBACK;
  return `${url.pathname}${url.search}`;
}
