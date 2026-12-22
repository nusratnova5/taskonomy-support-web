import "server-only";
import { asc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { topics } from "@/db/schema";
import { requirePage } from "@/lib/auth/session";

export const allTopics = () => getDb().select().from(topics).orderBy(asc(topics.position), asc(topics.title));

/** Checks the team member, then reads the address: "new" or a number. */
export async function editorRequest(
  params: Promise<{ id: string }>,
  searchParams: Promise<Record<string, string | string[] | undefined>>,
) {
  await requirePage("content");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (id !== "new" && !/^[1-9]\d{0,8}$/.test(id)) notFound();
  return {
    id: id === "new" ? null : Number(id),
    saved: query.saved === "1",
    error: typeof query.error === "string" ? query.error.slice(0, 200) : undefined,
  };
}
