import { afterAll, beforeAll, expect, it } from "vitest";
import { runChecks } from "@/lib/status/checks";
import { close, db, setup } from "./helpers";

beforeAll(setup);
afterAll(close);

it("finds everything working when the database answers and email is set up", async () => {
  const { overall, checks } = await runChecks(db, { SMTP_URL: "smtp://x", MAIL_FROM: "a@x.com" });
  expect(overall).toBe("operational");
  expect(checks.map((c) => c.name)).toEqual(["Website", "Database", "Email"]);
});

it("reports missing email settings as down", async () => {
  const { overall, checks } = await runChecks(db, {});
  expect(overall).toBe("down");
  expect(checks.find((c) => c.name === "Email")?.state).toBe("down");
});
