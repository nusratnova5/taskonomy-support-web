import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { paths } from "@/lib/content/cached";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return ["/", "/faq", "/changelog", "/status", ...(await paths())].map((path) => ({ url: new URL(path, site).href }));
}
