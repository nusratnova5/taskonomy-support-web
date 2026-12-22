import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { isBlocked } from "@/db/customers";
import { users } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";

const state = { role: "admin" as "admin" | "agent" };
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not-found"); } }));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/auth/session", () => ({
  requirePage: async () => ({ id: "33333333-3333-4333-8333-333333333333", email: "admin@x.com", name: "A", role: state.role, scope: "all" }),
}));

const { blockCustomer, unblockCustomer } = await import("@/app/team/customers/actions");
const form = (id: string) => {
  const data = new FormData();
  data.set("id", id);
  return data;
};
let id: string;

beforeAll(setup);
beforeEach(async () => {
  await empty();
  state.role = "admin";
  [{ id }] = await db.insert(users).values({ email: "ann@x.com", emailVerified: true }).returning({ id: users.id });
});
afterAll(close);

describe("block and unblock", () => {
  it("lets an admin do both", async () => {
    expect(await blockCustomer({}, form(id))).toEqual({ sent: 1 });
    expect(await isBlocked(db, "ann@x.com")).toBe(true);
    expect(await unblockCustomer({}, form(id))).toEqual({ sent: 1 });
    expect(await isBlocked(db, "ann@x.com")).toBe(false);
  });
  it("is closed to an agent", async () => {
    state.role = "agent";
    await expect(blockCustomer({}, form(id))).rejects.toThrow("not-found");
    expect(await isBlocked(db, "ann@x.com")).toBe(false);
  });
  it("answers a bad id with a message", async () => {
    expect(await blockCustomer({}, form("nope"))).toHaveProperty("error");
  });
});
