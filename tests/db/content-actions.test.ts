import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { articles } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";
import { seed } from "./seed";

const agent = { allowed: false };
const updateTag = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ updateTag, cacheLife: () => {}, cacheTag: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/auth/session", () => ({
  requireAgent: async () => {
    if (!agent.allowed) throw new Error("not-found");
    return { email: "agent@x.com", role: "agent" };
  },
}));

const { removeGuide, submitGuide } = await import("@/app/admin/content/actions");

beforeAll(setup);
beforeEach(async () => {
  await empty();
  updateTag.mockClear();
});
afterAll(close);

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

it("refuses someone who is not on the team, and changes nothing", async () => {
  agent.allowed = false;
  const { topic, live } = await seed();
  await expect(submitGuide(null, form({ topicId: String(topic.id), title: "X", body: "y", status: "published" }))).rejects.toThrow("not-found");
  await expect(removeGuide(form({ id: String(live.id) }))).rejects.toThrow("not-found");
  expect(await db.select().from(articles)).toHaveLength(2);
  expect(updateTag).not.toHaveBeenCalled();
});

it("saves, clears the cache and returns to the guide", async () => {
  agent.allowed = true;
  const { topic } = await seed();
  await expect(submitGuide(null, form({ topicId: String(topic.id), title: "X", body: "y", status: "published", position: "1" }))).rejects.toThrow("redirect:/admin/content/guides/");
  expect(updateTag).toHaveBeenCalledWith("content");
});

it("reports missing fields", async () => {
  agent.allowed = true;
  expect(await submitGuide(null, form({ title: "" }))).toHaveProperty("error");
});

it("edits with the version the editor was opened with, and insists on one", async () => {
  agent.allowed = true;
  const { topic, live } = await seed();
  const values = { id: String(live.id), topicId: String(topic.id), title: "New title", body: "y", status: "published" };
  expect(await submitGuide(null, form(values))).toEqual({ error: "Reload the page and try again." });
  await expect(submitGuide(null, form({ ...values, version: live.updatedAt.toISOString() }))).rejects.toThrow("redirect:");
});
