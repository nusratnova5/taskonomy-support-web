import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: ["/team", "/admin", "/tickets", "/account", "/login", "/signup", "/verify-email", "/forgot-password", "/reset-password"] },
    sitemap: new URL("/sitemap.xml", siteUrl()).href,
  };
}
