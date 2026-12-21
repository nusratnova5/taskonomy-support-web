import { readEnv } from "@/lib/env";

/** A production server with missing settings stops at once, not at the first visitor. */
export function checkSettings() {
  try {
    readEnv(process.env);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
  if (!process.env.SMTP_URL || !process.env.MAIL_FROM) {
    console.error("SMTP_URL or MAIL_FROM is missing: no email will be sent.");
  }
}
