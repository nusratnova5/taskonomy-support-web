import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { close, db, empty, setup } from "./helpers";

const state = { allowed: false };
const updateTag = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ updateTag, refresh: () => {}, cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/auth/session", () => ({
  requirePage: async () => {
    if (!state.allowed) throw new Error("not-found");
    return { email: "agent@x.com", role: "agent", scope: "all" };
  },
}));

const actions = await import("@/app/team/changelog/actions");

beforeAll(setup);
beforeEach(async () => {
  await empty();
  updateTag.mockClear();
  state.allowed = false;
});
afterAll(close);

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

it("refuses anyone who is not on the team", async () => {
  const calls = [
    actions.submitEntry({}, form({})),
    actions.removeEntry(form({ id: "1" })),
  ];
  for (const call of calls) await expect(call).rejects.toThrow("not-found");
  expect(updateTag).not.toHaveBeenCalled();
});
