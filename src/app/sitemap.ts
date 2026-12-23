import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { forumPaths } from "@/db/forum";
import { paths } from "@/lib/content/cached";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [guides, answered] = await Promise.all([paths(), forumPaths(getDb())]);
  return ["/", "/docs", "/faq", "/community", "/changelog", "/contact", ...guides, ...answered].map((path) => ({ url: new URL(path, siteUrl()).href }));
}
