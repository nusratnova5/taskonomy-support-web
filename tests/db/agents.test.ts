import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { getAgentRole } from "@/db/agents";
import { agents } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";

beforeAll(setup);
beforeEach(async () => {
  await empty();
});
afterAll(close);

it("finds an agent whatever the letter case", async () => {
  await db.insert(agents).values({ email: "boss@x.com", role: "admin" });
  expect(await getAgentRole(db, " Boss@X.com ")).toBe("admin");
});

it("returns null for a customer", async () => {
  expect(await getAgentRole(db, "c@x.com")).toBeNull();
});
