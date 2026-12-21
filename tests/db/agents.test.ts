import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { addAgent, getAgentRole } from "@/db/agents";
import { close, db, empty, setup } from "./helpers";

beforeAll(setup);
beforeEach(async () => {
  await empty();
});
afterAll(close);

it("finds an agent whatever the letter case", async () => {
  await addAgent(db, " Boss@X.com ", "admin");
  expect(await getAgentRole(db, "boss@x.com")).toBe("admin");
});

it("changes the role when an agent is added again", async () => {
  await addAgent(db, "boss@x.com", "agent");
  await addAgent(db, "boss@x.com", "admin");
  expect(await getAgentRole(db, "boss@x.com")).toBe("admin");
});

it("returns null for a customer", async () => {
  expect(await getAgentRole(db, "c@x.com")).toBeNull();
});
