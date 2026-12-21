import type { MetadataRoute } from "next";
import { paths } from "@/lib/content/cached";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return ["/", "/faq", "/changelog", "/status", ...(await paths())].map((path) => ({ url: new URL(path, site).href }));
}
