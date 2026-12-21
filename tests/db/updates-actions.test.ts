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
  requireAgent: async () => {
    if (!state.allowed) throw new Error("not-found");
    return { email: "agent@x.com", role: "agent" };
  },
}));

const actions = await import("@/app/admin/updates-actions");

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
    actions.changeComponent({}, form({ id: "1", state: "down" })),
    actions.addComponent({}, form({ name: "x" })),
    actions.removeComponent(form({ id: "1" })),
    actions.openIncident({}, form({})),
    actions.postUpdate({}, form({})),
    actions.removeIncident(form({ id: "1" })),
  ];
  for (const call of calls) await expect(call).rejects.toThrow("not-found");
  expect(updateTag).not.toHaveBeenCalled();
});

it("publishes a status change at once", async () => {
  state.allowed = true;
  expect(await actions.openIncident({}, form({ title: "T", state: "investigating", body: "B" }))).toEqual({ sent: 1 });
  expect(updateTag).toHaveBeenCalledWith("status");
});
