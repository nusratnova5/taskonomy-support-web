import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { agents, tags } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";

const state = { role: "agent" };
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/auth/session", () => ({
  requireAdmin: async () => {
    if (state.role !== "admin") throw new Error("not-found");
    return { email: "me@x.com", role: state.role };
  },
}));

const actions = await import("@/app/team/members/actions");
beforeAll(setup);
beforeEach(empty);
afterAll(close);

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

it("lets only an admin change the team", async () => {
  state.role = "agent";
  await expect(actions.addMember({}, form({ email: "n@x.com", role: "admin" }))).rejects.toThrow("not-found");
  await expect(actions.dropMember({}, form({ email: "n@x.com" }))).rejects.toThrow("not-found");
  state.role = "admin";
  expect(await actions.addMember({}, form({ email: "N@x.com", role: "agent" }))).toMatchObject({ sent: 1 });
  expect(await db.select().from(agents)).toMatchObject([{ email: "n@x.com" }]);
});

it("lets only an admin rename or delete a tag", async () => {
  const [tag] = await db.insert(tags).values({ name: "old" }).returning();
  state.role = "agent";
  await expect(actions.renameTicketTag({}, form({ id: String(tag.id), name: "new" }))).rejects.toThrow("not-found");
  await expect(actions.deleteTicketTag({}, form({ id: String(tag.id) }))).rejects.toThrow("not-found");
  state.role = "admin";
  expect(await actions.renameTicketTag({}, form({ id: String(tag.id), name: "new" }))).toEqual({ sent: 1 });
  expect(await actions.renameTicketTag({}, form({ id: String(tag.id), name: " " }))).toHaveProperty("error");
  expect(await db.select().from(tags)).toMatchObject([{ name: "new" }]);
  await actions.deleteTicketTag({}, form({ id: String(tag.id) }));
  expect(await db.select().from(tags)).toEqual([]);
});

it("opens the tag that was kept after a merge, as the merged one is gone", async () => {
  const [from, into] = await db.insert(tags).values([{ name: "refunds" }, { name: "refund" }]).returning();
  const merge = () => actions.mergeTicketTag({}, form({ id: String(from.id), into: String(into.id) }));
  state.role = "agent";
  await expect(merge()).rejects.toThrow("not-found");
  state.role = "admin";
  await expect(merge()).rejects.toThrow(`redirect:/team/members?tag=${into.id}&merged=1`);
  expect(await db.select().from(tags)).toMatchObject([{ name: "refund" }]);
  expect(await merge()).toEqual({ error: "That tag no longer exists." });
});
