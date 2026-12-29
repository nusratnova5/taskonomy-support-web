import { siteUrl } from "@/lib/site";
import { renderHtml, type Layout } from "./layout";
import type { Mail } from "./send";

const designed = (mail: Mail, layout: Layout): Mail => ({ ...mail, html: renderHtml(layout, siteUrl()) });

/** Account mail. Nothing the person typed is repeated, so nobody can use it to send their own text. */
export const confirmMail = (to: string, url: string): Mail => designed({
  to,
  subject: "Confirm your email",
  text: `Confirm your address for Taskonomy Support:\n\n${url}\n\nYou will be asked for the password you chose, to make sure it was you who signed up. If you did not sign up, ignore this email and the account stays unusable.`,
}, { heading: "Confirm your email", paragraphs: ["Confirm your address to finish creating your Taskonomy Support account.", "You will be asked for the password you chose, to make sure it was you who signed up."], action: { label: "Confirm email", url }, note: "If you did not sign up, ignore this email and the account stays unusable." });

export const resetMail = (to: string, url: string): Mail => designed({
  to,
  subject: "Reset your password",
  text: `Choose a new password for Taskonomy Support:\n\n${url}\n\nThe link works once, for one hour. If you did not ask for it, ignore this email.`,
}, { heading: "Reset your password", paragraphs: ["Choose a new password for your Taskonomy Support account."], action: { label: "Choose a new password" , url }, note: "The link works once, for one hour. If you did not ask for it, ignore this email." });

export const existingMail = (to: string, site: string): Mail => designed({
  to,
  subject: "You already have an account",
  text: `Someone tried to sign up with this address, which already has an account.\n\nSign in: ${site}/login\nForgot your password? ${site}/forgot-password\n\nIf this was not you, there is nothing to do.`,
}, { heading: "You already have an account", paragraphs: ["Someone tried to sign up with this address, which already has an account."], action: { label: "Sign in", url: `${site}/login` }, note: "Forgot your password? Use the link on the sign-in page. If this was not you, there is nothing to do." });
