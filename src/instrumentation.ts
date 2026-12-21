import type { Instrumentation } from "next";
import { readEnv } from "@/lib/env";

/** A production server with missing settings stops at once, not at the first visitor. */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  readEnv(process.env);
  if (!process.env.SMTP_URL || !process.env.MAIL_FROM) {
    console.error("SMTP_URL or MAIL_FROM is missing: no email will be sent.");
  }
}

/** One line per server error, easy for a log service to collect. */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  // The path can hold a private link token, so only the route pattern is logged.
  console.error(
    JSON.stringify({
      level: "error",
      message: error instanceof Error ? error.message : String(error),
      method: request.method,
      route: context.routePath,
    }),
  );
};
