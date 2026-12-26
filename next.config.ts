import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // A self-contained server for the Docker image.
  output: "standalone",
  // Lets other devices on the network use the dev server, at the address in NEXT_PUBLIC_SITE_URL.
  // Any address on a home or office network (192.168.x.x) is allowed too, so a phone on the same Wi-Fi works as the address changes.
  allowedDevOrigins: [...(process.env.NEXT_PUBLIC_SITE_URL ? [new URL(process.env.NEXT_PUBLIC_SITE_URL).hostname] : []), "192.168.*.*"],
  // The team area used to live at /admin.
  redirects: async () => [
    { source: "/admin/team", destination: "/team/members", permanent: true },
    { source: "/admin/settings", destination: "/team/members", permanent: true },
    { source: "/admin/tickets/:id", destination: "/team/inbox/:id", permanent: true },
    { source: "/admin/replies", destination: "/team/saved-replies", permanent: true },
    { source: "/admin", destination: "/team/inbox", permanent: true },
    { source: "/admin/:path*", destination: "/team/:path*", permanent: true },
    { source: "/team", destination: "/team/inbox", permanent: true },
    // The community used to be called the forum. Emails already sent link there.
    { source: "/forum/:path*", destination: "/community/:path*", permanent: true },
  ],
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
      ],
    },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
