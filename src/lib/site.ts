/** The address of this site, without a slash at the end. */
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** The Taskonomy app itself, where the guides send people to do the thing. */
export const APP_URL = "https://dash.taskonomy.app/";

/** Where "Contact us" goes. Someone who is signed in is sent on to the form for a new ticket. */
export const HELP = "/contact";
