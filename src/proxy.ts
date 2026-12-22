import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { getAuth } from "@/lib/auth/server";

/** Renews the session cookie while it is used. Access checks stay in the pages. */
export async function proxy(request: NextRequest) {
  const response = NextResponse.next();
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
  // Uploads check the session themselves; see api/attachments/route.ts. Chat streams do too, and stay open too long for a refresh.
  matcher: ["/((?!_next/static|_next/image|brand/|favicon.ico|api/attachments|api/auth|api/chat|api/health).*)"],
};
