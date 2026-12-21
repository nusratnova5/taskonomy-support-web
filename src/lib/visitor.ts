import { headers } from "next/headers";

/**
 * Set by our own proxy. In x-forwarded-for only the last address is ours;
 * anything before it came from the visitor and can be made up.
 */
export async function visitorAddress() {
  const all = await headers();
  return all.get("x-real-ip") || all.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
}
