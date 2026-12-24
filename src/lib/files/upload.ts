/** Shared by the two upload routes. */
import { NextResponse, type NextRequest } from "next/server";

export const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Route handlers have no built-in check of where a request came from, unlike server actions. */
export function isFromThisSite(request: NextRequest): boolean {
  const site = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).origin;
  return request.headers.get("origin") === site;
}
