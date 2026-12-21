import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { logSearch, searchContent } from "@/db/search";
import { searchLog } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";
import { seed } from "./seed";

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await seed();
});
afterAll(close);

describe("searchContent", () => {
  it("matches the start of a word, in published guides and FAQs only", async () => {
    const hits = await searchContent(db, "biomet");
    expect(hits.map((h) => h.title).sort()).toEqual([
      "Biometric attendance devices",
      "Do you support biometric clocks?",
    ]);
    expect(hits.find((h) => h.kind === "guide")?.href).toBe("/docs/time/biometric");
  });
  it.each(["", "   ", "\"'&|!():*<>", "'; drop table articles; --", "the"])(
    "copes with %j",
    async (query) => expect(await searchContent(db, query)).toEqual([]),
  );
  it("records what people searched for", async () => {
    await logSearch(db, "x".repeat(500), 0);
    const [row] = await db.select().from(searchLog);
    expect(row.query).toHaveLength(200);
  });
});

it.each(["biometri", "attendan", "terminal doesn't", "can't connect ZKTeco"])("finds the guide for %j", async (query) => {
  expect((await searchContent(db, query)).map((h) => h.href)).toContain("/docs/time/biometric");
});

it("matches a half-typed long word", async () =>
  expect((await searchContent(db, "notifica")).map((h) => h.href)).toContain("/docs/time/biometric"));
