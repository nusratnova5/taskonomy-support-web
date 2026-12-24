import { sql } from "drizzle-orm";
import type { Database } from "@/db/client";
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

function email(env: Record<string, string | undefined>): Check {
  const set = Boolean(env.SMTP_URL && env.MAIL_FROM);
  return set
    ? { name: "Email", state: "operational", detail: "Set up to send. This does not check that each email arrives." }
    : { name: "Email", state: "down", detail: "Not set up, so nobody gets any email. Ask whoever runs the website to add the email settings (SMTP_URL and MAIL_FROM)." };
}

/** Looks at the running site each time, so nobody has to keep it up to date. */
export async function runChecks(db: Database, env: Record<string, string | undefined> = process.env) {
  const checks: Check[] = [{ name: "Website", state: "operational", detail: "The website is open." }, await database(db), email(env)];
  return { checks, overall: worst(checks.map((c) => c.state)), checkedAt: new Date() };
}
