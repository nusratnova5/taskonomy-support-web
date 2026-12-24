import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { explainRating, rateArticle } from "@/db/ratings";
import { articleRatings } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";
import { seed } from "./seed";

const visitor = "11111111-1111-4111-8111-111111111111";
beforeAll(setup);
beforeEach(empty);
afterAll(close);

it("keeps one vote per visitor, and none on drafts", async () => {
  const { live, draft } = await seed();
  expect(await rateArticle(db, live.id, visitor, true)).toBe(true);
  expect(await rateArticle(db, live.id, visitor, false)).toBe(true);
  expect(await db.select().from(articleRatings)).toMatchObject([{ helpful: false }]);
  expect(await rateArticle(db, draft.id, visitor, true)).toBe(false);
  expect(await rateArticle(db, 999999, visitor, true)).toBe(false);
});

it("keeps what was missing with a No, and drops it with a Yes", async () => {
  const { live } = await seed();
  const saved = async () => (await db.select().from(articleRatings)).map((row) => row.comment);
  expect(await explainRating(db, live.id, visitor, "Nothing to add it to")).toBe(false);
  await rateArticle(db, live.id, visitor, false);
  expect(await explainRating(db, live.id, visitor, "No picture")).toBe(true);
  await rateArticle(db, live.id, visitor, false);
  expect(await saved()).toEqual(["No picture"]);
  await rateArticle(db, live.id, visitor, true);
  expect(await saved()).toEqual([null]);
  expect(await explainRating(db, live.id, visitor, "Too late")).toBe(false);
});
