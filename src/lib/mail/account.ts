import type { Mail } from "./send";

/** Account mail. Nothing the person typed is repeated, so nobody can use it to send their own text. */
export const confirmMail = (to: string, url: string): Mail => ({
  to,
  subject: "Confirm your email",
  text: `Confirm your address for Taskonomy Support:\n\n${url}\n\nYou will be asked for the password you chose, to make sure it was you who signed up. If you did not sign up, ignore this email and the account stays unusable.`,
});

export const resetMail = (to: string, url: string): Mail => ({
  to,
  subject: "Reset your password",
  text: `Choose a new password for Taskonomy Support:\n\n${url}\n\nThe link works once, for one hour. If you did not ask for it, ignore this email.`,
});

export const existingMail = (to: string, siteUrl: string): Mail => ({
  to,
  subject: "You already have an account",
  text: `Someone tried to sign up with this address, which already has an account.\n\nSign in: ${siteUrl}/login\nForgot your password? ${siteUrl}/forgot-password\n\nIf this was not you, there is nothing to do.`,
});
