/** The address of this site, without a slash at the end. */
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** Where "Get help" goes. Someone who is signed in is sent on to the form for a new ticket. */
export const HELP = "/contact";
