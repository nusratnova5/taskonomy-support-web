import { sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import { emailHealth } from "@/db/email-log";
import { canEmail } from "@/lib/mail/send";
import { worst, type ComponentState } from "./states";

export type Check = { name: string; state: ComponentState; detail: string };

/** Slower than this and the site still works, but people notice. */
const SLOW_MS = 1000;

async function database(db: Database): Promise<Check> {
  const started = performance.now();
  try {
    await db.execute(sql`select 1`);
  } catch (error) {
    console.error("Status check: database unreachable", error);
    return { name: "Database", state: "down", detail: "The site cannot reach its data, so most pages do not work. Tell whoever runs the website." };
  }
  const ms = Math.round(performance.now() - started);
  const slow = ms > SLOW_MS;
  return { name: "Database", state: slow ? "degraded" : "operational", detail: slow ? "Working, but slower than it should be. Pages may take a while to open." : "Tickets, guides and accounts load normally." };
}

async function email(db: Database, env: Record<string, string | undefined>): Promise<Check> {
  if (!canEmail(env)) {
    return { name: "Email", state: "down", detail: "Not set up, so nobody gets any email. Ask whoever runs the website to add the email settings (SMTP_HOST, SMTP_PASSWORD and MAIL_FROM)." };
  }
  try {
    const { failedLastDay, latest, lastSentAt, broken } = await emailHealth(db);
    if (broken && latest) {
      return { name: "Email", state: "down", detail: `Emails are failing to send (${latest.error ?? "unknown error"}). Ask whoever runs the website to check the email settings and the mailbox.` };
    }
    if (failedLastDay > 0) {
      const now = latest?.status === "failed" ? "The latest one failed too." : "The latest one went out.";
      return { name: "Email", state: "degraded", detail: `${failedLastDay} ${failedLastDay === 1 ? "email" : "emails"} could not be sent in the last 24 hours. ${now}` };
    }
    return { name: "Email", state: "operational", detail: lastSentAt ? "Sending normally. The last email went out " + lastSentAt.toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }) + "." : "Set up to send. No email has been sent yet." };
  } catch (error) {
    console.error("Status check: could not read the email log", error);
    return { name: "Email", state: "operational", detail: "Set up to send. The log of sent emails could not be read." };
  }
}

/** Looks at the running site each time, so nobody has to keep it up to date. */
export async function runChecks(db: Database, env: Record<string, string | undefined> = process.env) {
  const checks: Check[] = [{ name: "Website", state: "operational", detail: "The website is open." }, await database(db), await email(db, env)];
  return { checks, overall: worst(checks.map((c) => c.state)), checkedAt: new Date() };
}
