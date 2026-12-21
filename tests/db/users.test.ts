import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { users } from "@/db/schema";
import { upsertUser } from "@/db/users";
import { close, db, empty, setup } from "./helpers";

beforeAll(setup);
beforeEach(async () => {
  await empty();
});
afterAll(close);

it("updates the same user instead of adding a second row", async () => {
  const id = "11111111-1111-4111-8111-111111111111";
  await upsertUser(db, { id, email: "A@x.com", name: "A" });
  await upsertUser(db, { id, email: "a@x.com", name: "B" });
  expect(await db.select().from(users)).toMatchObject([{ email: "a@x.com", name: "B" }]);
});
