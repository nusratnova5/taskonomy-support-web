import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { AUTH_DEADLINE_MS, withDeadline } from "@/lib/deadline";
import { cookieOptions, supabaseConfig } from "@/lib/supabase/config";

/** Keeps the session cookie fresh. Access checks stay in the pages. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = supabaseConfig();
  if (!config) return response;

  const supabase = createServerClient(config.url, config.key, {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });
  try {
    await withDeadline(supabase.auth.getClaims(), AUTH_DEADLINE_MS);
  } catch (error) {
    console.error("Could not refresh the session", error);
  }
  return response;
}

export const config = {
  // Uploads check the session themselves; see api/attachments/route.ts.
  matcher: ["/((?!_next/static|_next/image|brand/|favicon.ico|api/attachments|api/health).*)"],
};
