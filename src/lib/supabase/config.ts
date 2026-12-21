/** Null until the keys are filled in. Written out in full so Next can inline them for the browser. */
export function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

/** Session cookies are only sent over HTTPS once deployed. */
export const cookieOptions = { secure: process.env.NODE_ENV === "production" };
