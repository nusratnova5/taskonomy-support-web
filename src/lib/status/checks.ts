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
    return { name: "Database", state: "down", detail: "Cannot reach the database." };
  }
  const ms = Math.round(performance.now() - started);
  return { name: "Database", state: ms > SLOW_MS ? "degraded" : "operational", detail: `Answered in ${ms} ms.` };
}

function email(env: Record<string, string | undefined>): Check {
  const set = Boolean(env.SMTP_URL && env.MAIL_FROM);
  return set
    ? { name: "Email", state: "operational", detail: "Sending is set up." }
    : { name: "Email", state: "down", detail: "SMTP_URL or MAIL_FROM is missing, so no email is sent." };
}

/** Looks at the running site each time, so nobody has to keep it up to date. */
export async function runChecks(db: Database, env: Record<string, string | undefined> = process.env) {
  const checks: Check[] = [{ name: "Website", state: "operational", detail: "This page loaded." }, await database(db), email(env)];
  return { checks, overall: worst(checks.map((c) => c.state)), checkedAt: new Date() };
}
