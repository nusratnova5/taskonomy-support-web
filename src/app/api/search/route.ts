import type { NextRequest } from "next/server";
import { getDb } from "@/db/client";
import { suggest } from "@/lib/search/suggest";
import { visitorAddress } from "@/lib/visitor";

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q") ?? "";
  const address = await visitorAddress();
  try {
    const answer = await suggest(getDb(), query, address);
    return answer.status === 200
      ? reply({ hits: answer.hits })
      : reply({ error: "Too many searches. Wait a minute." }, 429);
  } catch (error) {
    console.error("Search failed", error);
    return reply({ error: "Search is not working." }, 500);
  }
}
