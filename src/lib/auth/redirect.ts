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
  // The one anchor kept is a link to a reply, so an email can bring someone back to the reply it was about.
  const anchor = /^#reply-\d+$/.test(url.hash) ? url.hash : "";
  return `${url.pathname}${url.search}${anchor}`;
}

/** The page asked for before signing in, or null when there was none (or it was not a local path). */
export function requestedNext(value: string | null | undefined): string | null {
  const path = safeNext(value);
  return value && (path !== FALLBACK || value === FALLBACK) ? path : null;
}

/** Where sign-in ends when no page was asked for: team members work in the inbox, customers see their tickets. */
export const CONTINUE = "/login/continue";

/** Why someone who wanted to open `next` has to sign in, or null when that says nothing useful. */
export function signInReason(next: string | null): string | null {
  const path = next?.split("?")[0] ?? "";
  if (path === "/tickets/new") return next!.includes("visibility=public") ? "Sign in to ask the community." : "Sign in to send us your question.";
  if (/^\/tickets(\/\d+)?$/.test(path)) return "Sign in to see your tickets.";
  // To reply, to like or to open files: the address is the same.
  if (/^\/community\/\d+$/.test(path)) return "Sign in to continue with this question.";
  return null;
}
