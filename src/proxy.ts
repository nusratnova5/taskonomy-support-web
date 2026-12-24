import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/client";
import { publishedPaths } from "@/db/content";
import { isPublic } from "@/db/forum";
import { getAuth } from "@/lib/auth/server";
import { rowId } from "@/lib/form";

/** A guide, topic or public ticket that is not there. */
async function isMissing(path: string): Promise<boolean> {
  if (path.startsWith("/docs/")) return !(await publishedPaths(getDb())).includes(path);
  if (path.startsWith("/community/")) {
    const id = rowId.safeParse(path.slice("/community/".length));
    return !id.success || !(await isPublic(getDb(), id.data));
  }
  return false;
}

/** Answers 404 for missing public pages and renews the session cookie while it is used. Access checks stay in the pages. */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // Next sends status 200 before a page can look anything up, so this is checked here.
  // Not for links followed within the site, which browsers fetch as "empty": nobody sees their status.
  if (["GET", "HEAD"].includes(request.method) && request.headers.get("sec-fetch-dest") !== "empty") {
    const missing = await isMissing(pathname).catch((error) => console.error("Could not check the address", error));
    if (missing) return NextResponse.rewrite(new URL("/_not-found", request.url));
  }

  // For the way back after signing in; see requireAgent.
  const forwarded = new Headers(request.headers);
  forwarded.set("x-path", pathname + search);
  const response = NextResponse.next({ request: { headers: forwarded } });
  if (!getSessionCookie(request)) return response;
  try {
    const { headers } = await getAuth().api.getSession({ headers: request.headers, returnHeaders: true });
    headers.getSetCookie().forEach((cookie) => response.headers.append("set-cookie", cookie));
  } catch (error) {
    console.error("Could not refresh the session", error);
  }
  return response;
}

export const config = {
  // Uploads check the session themselves; see api/attachments/route.ts and api/pictures/route.ts.
  // api/team is asked by open pages on their own, which must not keep a session alive.
  matcher: ["/((?!_next/static|_next/image|brand/|guides/|favicon.ico|api/attachments|api/pictures|api/team|api/auth|api/health).*)"],
};
