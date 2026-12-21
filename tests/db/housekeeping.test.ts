import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { housekeeping } from "@/db/housekeeping";
import { attachments, searchLog } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";

beforeAll(setup);
beforeEach(empty);
afterAll(close);

it("removes only what is old", async () => {
  const old = new Date(Date.now() - 100 * 86_400_000);
  const id = "11111111-1111-4111-8111-111111111111";
  await db.insert(searchLog).values([{ query: "old", results: 0, createdAt: old }, { query: "new", results: 0 }]);
  await db.insert(attachments).values({ id, uploader: id, fileName: "a", contentType: "application/pdf", size: 1, createdAt: old });
  expect(await housekeeping(db)).toEqual([id]);
  expect((await db.select().from(searchLog)).map((r) => r.query)).toEqual(["new"]);
});
