import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { limitChanges, overLimit, readLimits, saveLimits } from "@/db/limits";
import { auditLog, limits } from "@/db/schema";
import { LIMIT_KEYS } from "@/lib/limits";
import { close, db, empty, setup } from "./helpers";

const state = { role: "admin" };
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/auth/session", () => ({
  requireAdmin: async () => {
    if (state.role !== "admin") throw new Error("not-found");
    return { email: "me@x.com", role: state.role };
  },
}));
const { changeLimits } = await import("@/app/team/limits/actions");

beforeAll(setup);
beforeEach(async () => {
  await empty();
  state.role = "admin";
});
afterAll(close);

const START = { publicTickets: 5, tickets: 10, ownReplies: 30, forumReplies: 20, likes: 100 };
/** The form as the page sends it: a number that is switched off is not sent. */
const form = (values: Partial<Record<keyof typeof START, string | null>> = {}) => {
  const data = new FormData();
  for (const key of LIMIT_KEYS) {
    const value = values[key] === undefined ? String(START[key]) : values[key];
    if (value === null) continue;
    data.set(`${key}-on`, "on");
    data.set(key, value);
  }
  return data;
};

it("starts with the numbers the site already used", async () => {
  expect(await readLimits(db)).toEqual(Object.fromEntries(LIMIT_KEYS.map((key) => [key, { on: true, amount: START[key] }])));
  expect(Object.keys(START)).toEqual([...LIMIT_KEYS]);
});

it("saves a new number, and uses it at once", async () => {
  expect(await changeLimits({}, form({ likes: "2" }))).toEqual({ sent: 1 });
  expect((await readLimits(db)).likes).toEqual({ on: true, amount: 2 });
  expect(await overLimit(db, "likes", "ann")).toBeNull();
  expect(await overLimit(db, "likes", "ann")).toBeNull();
  expect(await overLimit(db, "likes", "ann")).toContain("2 times an hour");
  // Each person has their own count.
  expect(await overLimit(db, "likes", "bob")).toBeNull();
  await changeLimits({}, form({ likes: "3" }));
  expect(await overLimit(db, "likes", "ann")).toBeNull();
});

it("switches a limit off, and remembers its number for when it is switched on again", async () => {
  await changeLimits({}, form({ publicTickets: "1" }));
  await changeLimits({}, form({ publicTickets: null }));
  expect((await readLimits(db)).publicTickets).toEqual({ on: false, amount: 1 });
  for (let i = 0; i < 8; i++) expect(await overLimit(db, "publicTickets", "ann")).toBeNull();
  await changeLimits({}, form({ publicTickets: "1" }));
  expect(await overLimit(db, "publicTickets", "ann")).toBeNull();
  expect(await overLimit(db, "publicTickets", "ann")).toBe("You can open 1 public ticket a day. Send it privately to our team instead, or try again tomorrow.");
});

it("refuses anything but a whole number from 1 to 1,000, and then saves nothing", async () => {
  for (const bad of ["0", "-1", "1001", "1.5", "1e2", "abc", "", " "]) {
    expect(await changeLimits({}, form({ likes: "7", tickets: bad })), bad).toEqual({ error: "All new tickets: enter a whole number from 1 to 1,000." });
  }
  expect(await db.select().from(limits)).toEqual([]);
  await expect(db.execute(sql`insert into limits (key, amount) values ('likes', 0)`)).rejects.toThrow();
});

it("is for admins only", async () => {
  state.role = "agent";
  await expect(changeLimits({}, form({ likes: "1" }))).rejects.toThrow("not-found");
  expect(await db.select().from(limits)).toEqual([]);
});

it("records who changed what, and only real changes", async () => {
  await changeLimits({}, form());
  expect(await db.select().from(auditLog)).toEqual([]);
  await changeLimits({}, form({ publicTickets: "8", likes: null }));
  await saveLimits(db, "other@x.com", { likes: { on: true } });
  expect((await limitChanges(db)).map(({ actor, key, change }) => [actor, key, change])).toEqual([
    ["other@x.com", "likes", "no limit → 100 an hour"],
    ["me@x.com", "likes", "100 an hour → no limit"],
    ["me@x.com", "publicTickets", "5 a day → 8 a day"],
  ]);
});
