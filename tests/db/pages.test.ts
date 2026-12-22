import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { getAgent } from "@/db/agents";
import { saveMember } from "@/db/team";
import { close, db, empty, setup } from "./helpers";

beforeAll(setup);
beforeEach(empty);
afterAll(close);

it("starts an agent with the inbox only and opens pages one person at a time", async () => {
  await saveMember(db, "x", "dee@x.com", "agent");
  await saveMember(db, "x", "eli@x.com", "agent", "all", ["content", "reports"]);
  expect((await getAgent(db, "dee@x.com"))?.pages).toEqual([]);
  expect((await getAgent(db, "eli@x.com"))?.pages).toEqual(["content", "reports"]);
});

it("keeps the pages when a change does not mention them, and takes them away when asked", async () => {
  await saveMember(db, "x", "eli@x.com", "agent", "assigned", ["content"]);
  await saveMember(db, "x", "eli@x.com", "agent", "all");
  expect((await getAgent(db, "eli@x.com"))?.pages).toEqual(["content"]);
  await saveMember(db, "x", "eli@x.com", "agent", "all", []);
  expect((await getAgent(db, "eli@x.com"))?.pages).toEqual([]);
});

it("lets an admin open every page", async () => {
  await saveMember(db, "x", "boss@x.com", "admin");
  expect((await getAgent(db, "boss@x.com"))?.pages).toHaveLength(6);
});
