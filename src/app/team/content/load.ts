import "server-only";
import { asc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { topics } from "@/db/schema";
import { requirePage } from "@/lib/auth/session";
import type { Params } from "@/lib/params";
import type { TeamPage } from "@/lib/team/pages";

export const allTopics = () => getDb().select().from(topics).orderBy(asc(topics.position), asc(topics.title));

/** Checks that the team member may open `page`, then reads the address: "new" or a number. */
export async function editorRequest(
  page: TeamPage,
  params: Promise<{ id: string }>,
  searchParams: Promise<Params>,
) {
  await requirePage(page);
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (id !== "new" && !/^[1-9]\d{0,8}$/.test(id)) notFound();
  return {
    id: id === "new" ? null : Number(id),
    saved: query.saved === "1",
    error: typeof query.error === "string" ? query.error.slice(0, 200) : undefined,
  };
}
