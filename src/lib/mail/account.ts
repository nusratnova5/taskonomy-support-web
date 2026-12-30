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

/** To someone an admin just added to the team. Without an account yet they are asked to create one with this address; with one, they are told it now works. */
export const teamMail = (to: string, role: "agent" | "admin", site: string, joined: boolean): Mail => {
  const as = role === "admin" ? "an admin" : "an agent";
  const url = joined ? `${site}/team/inbox` : `${site}/signup`;
  const text = joined
    ? `You were added to the Taskonomy Support team as ${as}.\n\nOpen the team inbox:\n${url}\n\nIf you did not expect this, you can ignore this email.`
    : `You were added to the Taskonomy Support team as ${as}.\n\nCreate your account with this exact email address and confirm it, and your access starts right away:\n${url}\n\nIf you already have an account with another address, use this one anyway: access follows the address. If you did not expect this, you can ignore this email.`;
  return designed({ to, subject: "You were added to the Taskonomy Support team", text }, {
    heading: "You joined the support team",
    paragraphs: joined ? [`An admin added you as ${as}. Your account already works for it.`] : [`An admin added you as ${as}. Create your account with this exact email address and confirm it, and your access starts right away.`],
    action: { label: joined ? "Open the team inbox" : "Create your account", url },
    note: "If you did not expect this, you can ignore this email.",
  });
};
