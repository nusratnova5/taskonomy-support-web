import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { agents, auditLog, tickets, topics } from "@/db/schema";
import { tagsFor } from "@/db/tags";
import * as mine from "@/db/tickets";
import { close, db, empty, setup, join } from "./helpers";

const state = { allowed: true };
const told = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/mail/notify", () => ({ tellCustomer: told, tellTeam: told, tellReply: told, tellAssignee: told, tellPreviousAssignee: told }));
vi.mock("@/lib/auth/session", () => ({
  requireAgent: async () => {
    if (!state.allowed) throw new Error("not-found");
    return { id: "33333333-3333-4333-8333-333333333333", email: "agent@x.com", name: "Agent", role: "agent", scope: "all" };
  },
}));

const actions = await import("@/app/team/actions");
const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };
const make = async () => (await mine.createTicket(db, ann, { topicId: null, subject: "S", body: "B", priority: "normal", attachments: [] })).id;
const read = async (id: number) => (await db.select().from(tickets).where(eq(tickets.id, id)))[0];
const form = (values: Record<string, string | string[]>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) for (const item of [value].flat()) data.append(key, item);
  return data;
};
const change = (id: number, field: string, value: string, seen: string) =>
  actions.changeTicket({}, form({ id: String(id), field, value, seen }));
const bulk = (ids: number[], field: string, value: string) => actions.bulkChange({}, form({ id: ids.map(String), field, value }));

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await db.insert(agents).values({ email: "agent@x.com", role: "agent" });
  await join("agent@x.com");
  state.allowed = true;
  told.mockClear();
});
afterAll(close);

it("refuses anyone who is not on the team", async () => {
  const id = await make();
  state.allowed = false;
  await expect(change(id, "priority", "low", "normal")).rejects.toThrow("not-found");
  await expect(bulk([id], "status", "solved")).rejects.toThrow("not-found");
  expect((await read(id)).status).toBe("open");
});

it("changes one field and leaves the others, with a record", async () => {
  const id = await make();
  expect(await change(id, "assignee", "agent@x.com", "")).toEqual({ sent: 1 });
  expect(await read(id)).toMatchObject({ assignee: "agent@x.com", status: "open", priority: "normal" });
  const [topic] = await db.insert(topics).values({ slug: "s", title: "T", position: 0 }).returning();
  await change(id, "topicId", String(topic.id), "");
  expect((await read(id)).topicId).toBe(topic.id);
  expect((await db.select().from(auditLog)).map((r) => r.action)).toEqual(["ticket: assignee agent@x.com", `ticket: topicId ${topic.id}`]);
});

it("changes nothing from an out-of-date page", async () => {
  const id = await make();
  await change(id, "priority", "urgent", "normal");
  expect(await change(id, "priority", "low", "normal")).toHaveProperty("error");
  expect((await read(id)).priority).toBe("urgent");
});

it("refuses a stranger as assignee and an unknown topic", async () => {
  const id = await make();
  expect(await change(id, "assignee", "stranger@x.com", "")).toHaveProperty("error");
  expect(await change(id, "topicId", "999", "")).toHaveProperty("error");
  expect(await bulk([id], "assignee", "stranger@x.com")).toHaveProperty("error");
});

it("changes many, skipping missing ones, and emails each newly solved customer once", async () => {
  const [a, b] = [await make(), await make()];
  await change(a, "status", "solved", "open");
  told.mockClear();
  expect(await bulk([a, b, 999], "status", "solved")).toMatchObject({ message: "Changed 1 ticket." });
  expect(told).toHaveBeenCalledTimes(1);
  expect((await read(b)).status).toBe("solved");
});

it("tags and untags many", async () => {
  const [a, b] = [await make(), await make()];
  await bulk([a, b], "addTag", "billing");
  const tag = (await tagsFor(db, [a])).get(a)![0];
  await bulk([b], "removeTag", String(tag.id));
  expect([...(await tagsFor(db, [a, b])).keys()]).toEqual([a]);
  expect(await bulk([a], "addTag", "x".repeat(31))).toHaveProperty("error");
  expect(await bulk([], "status", "solved")).toHaveProperty("error");
});

it("counts only the tickets that really changed", async () => {
  const [a, b] = [await make(), await make()];
  const said = async (field: string, value: string, ids = [a, b]) => (await bulk(ids, field, value)).message;
  expect(await said("addTag", "x", [a, 999])).toBe("Changed 1 ticket.");
  expect(await said("addTag", "x")).toBe("Changed 1 ticket.");
  expect(await said("addTag", "x")).toBe("Changed 0 tickets.");
  expect(await said("removeTag", "424242")).toBe("Changed 0 tickets.");
  await change(a, "priority", "urgent", "normal");
  expect(await said("priority", "urgent")).toBe("Changed 1 ticket.");
});
