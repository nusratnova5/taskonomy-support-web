import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { emailHealth, logEmail, pruneEmailLog } from "@/db/email-log";
import { emailLog } from "@/db/schema";
import { runChecks } from "@/lib/status/checks";
import { close, db, setup } from "./helpers";

const env = { SMTP_HOST: "h", SMTP_PASSWORD: "p", MAIL_FROM: "a@x.com" };
const ok = (n = 1) => Promise.all(Array.from({ length: n }, () => logEmail(db, { to: "a@x.com", subject: "S", ok: true, attempts: 1 })));
const bad = (error = "ETIMEDOUT: slow") => logEmail(db, { to: "a@x.com", subject: "S", ok: false, attempts: 2, error });
const email = async () => (await runChecks(db, env)).checks.find((c) => c.name === "Email")!;

beforeAll(setup);
beforeEach(() => db.delete(emailLog));
afterAll(async () => {
  await db.delete(emailLog);
  await close();
});

it("is working with no log yet, and after sending normally", async () => {
  expect(await email()).toMatchObject({ state: "operational" });
  await ok();
  expect(await email()).toMatchObject({ state: "operational", detail: expect.stringContaining("Sending normally") });
});

it("is degraded after a failure that was followed by a send", async () => {
  await bad();
  await ok();
  expect(await email()).toMatchObject({ state: "degraded", detail: expect.stringContaining("1 email could not be sent") });
});

it("treats one failed email as degraded, but three in a row or a refused login as down", async () => {
  await ok();
  await bad("550: no such user");
  expect((await email()).state).toBe("degraded");
  await bad();
  await bad();
  expect(await email()).toMatchObject({ state: "down", detail: expect.stringContaining("failing") });
  await ok();
  await bad("EAUTH: Invalid login");
  expect((await email()).state).toBe("down");
});

it("ignores failures older than a day, and clears the log after 30 days", async () => {
  await bad();
  await db.update(emailLog).set({ createdAt: new Date(Date.now() - 25 * 3600_000) });
  expect((await emailHealth(db)).failedLastDay).toBe(0);
  await db.update(emailLog).set({ createdAt: new Date(Date.now() - 31 * 24 * 3600_000) });
  await ok();
  await pruneEmailLog(db, new Date(Date.now() - 30 * 24 * 3600_000));
  expect(await db.$count(emailLog)).toBe(1);
});

it("keeps only the address, subject and a short error", async () => {
  await logEmail(db, { to: "a@x.com", subject: "x".repeat(500), ok: false, attempts: 1, error: "y".repeat(900) });
  const [row] = await db.select().from(emailLog);
  expect(row.subject.length).toBeLessThanOrEqual(150);
  expect(row.error!.length).toBeLessThanOrEqual(300);
});
