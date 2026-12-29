import { readEnv } from "@/lib/env";
import { canEmail } from "@/lib/mail/send";

/** A production server with missing settings stops at once, not at the first visitor. */
export function checkSettings() {
  try {
    readEnv(process.env);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
  if (!canEmail()) {
    console.error("Email is not set up (MAIL_FROM with SMTP_HOST and SMTP_PASSWORD, or SMTP_URL): no email will be sent.");
  }
}
