import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { close, db, empty, setup } from "./helpers";
import { seed } from "./seed";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "9.9.9.9" }),
  // A new browser each time: the cookie alone must not be what limits.
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
const { rate } = await import("@/app/docs/[topic]/[guide]/actions");

beforeAll(setup);
beforeEach(empty);
afterAll(close);

it("stops one visitor from stuffing the votes", async () => {
  const { live } = await seed();
  const results = [];
  for (let i = 0; i < 31; i++) results.push(await rate(live.id, true));
  expect(results.filter(Boolean)).toHaveLength(30);
});
