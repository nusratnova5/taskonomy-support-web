import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/redirect";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const site = process.env.NEXT_PUBLIC_SITE_URL || origin;
  const failed = NextResponse.redirect(new URL("/login?error=link", site));

  const code = searchParams.get("code");
  if (!code) return failed;
  const supabase = await createServerSupabase();
  if (!supabase) return failed;
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return failed;
  return NextResponse.redirect(new URL(safeNext(searchParams.get("next")), site));
}
