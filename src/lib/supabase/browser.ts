import { createBrowserClient } from "@supabase/ssr";
import { cookieOptions, supabaseConfig } from "./config";

export function createBrowserSupabase() {
  const config = supabaseConfig();
  if (!config) throw new Error("Sign-in is not set up.");
  return createBrowserClient(config.url, config.key, { cookieOptions });
}
