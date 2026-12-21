import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { rateArticle } from "@/db/ratings";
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
