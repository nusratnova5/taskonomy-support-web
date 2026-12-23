import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { forumPaths } from "@/db/forum";
import { paths } from "@/lib/content/cached";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const [guides, answered] = await Promise.all([paths(), forumPaths(getDb())]);
  return ["/", "/faq", "/forum", "/changelog", ...guides, ...answered].map((path) => ({ url: new URL(path, site).href }));
}
