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

/** The page asked for before signing in, or null when there was none (or it was not a local path). */
export function requestedNext(value: string | null | undefined): string | null {
  const path = safeNext(value);
  return value && (path !== FALLBACK || value === FALLBACK) ? path : null;
}

/** Where sign-in ends when no page was asked for: team members work in the inbox, customers see their tickets. */
export const CONTINUE = "/login/continue";
