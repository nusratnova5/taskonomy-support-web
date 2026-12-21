const FALLBACK = "/tickets";
const BASE = "http://site.invalid";

/** Only ever returns a path on this site. */
export function safeNext(value: string | null | undefined): string {
  if (!value?.startsWith("/")) return FALLBACK;
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return FALLBACK;
  }
  if (url.origin !== BASE || url.pathname.startsWith("//") || value.includes("\\")) return FALLBACK;
  return `${url.pathname}${url.search}`;
}
