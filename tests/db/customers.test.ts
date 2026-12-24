import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CUSTOMERS_PER_PAGE, getCustomer, isBlocked, listCustomers, setBlocked } from "@/db/customers";
import { agents, auditLog, sessions, tickets, users } from "@/db/schema";
import * as mine from "@/db/tickets";
import { createAuth } from "@/lib/auth/server";
import { close, db, empty, setup } from "./helpers";

const auth = createAuth(db, { secret: "test-secret-that-is-long-enough-0123456789", siteUrl: "http://localhost:3000", send: async () => {} });

beforeAll(setup);
beforeEach(empty);
afterAll(close);

const everything = { email: "admin@x.com", scope: "all" } as const;

const person = (email: string, name: string | null = null) =>
  db.insert(users).values({ email, name, emailVerified: true }).returning().then(([row]) => row);

describe("listing", () => {
  it("counts each customer's tickets", async () => {
    const ann = await person("ann@x.com", "Ann");
    await person("bob@x.com");
    await mine.createTicket(db, ann, { topicId: null, subject: "S", body: "B", priority: "normal", attachments: [] });
    const { rows, total } = await listCustomers(db, {}, everything);
    expect(total).toBe(2);
    expect(rows.find((row) => row.email === "ann@x.com")?.tickets).toBe(1);
    expect(rows.find((row) => row.email === "bob@x.com")?.tickets).toBe(0);
  });
  it("searches by name or address, and treats % as plain text", async () => {
    await person("ann@x.com", "Ann Lee");
    await person("bob@x.com", "Bob");
    expect((await listCustomers(db, { q: "lee" }, everything)).rows.map((r) => r.email)).toEqual(["ann@x.com"]);
    expect((await listCustomers(db, { q: "bob@" }, everything)).total).toBe(1);
    expect((await listCustomers(db, { q: "%" }, everything)).total).toBe(0);
  });
  it("can show only blocked customers", async () => {
    const ann = await person("ann@x.com");
    await person("bob@x.com");
    await setBlocked(db, "admin@x.com", ann.id, true);
    expect((await listCustomers(db, { blocked: true }, everything)).rows.map((r) => r.email)).toEqual(["ann@x.com"]);
  });
  it("shows the last page to someone who asks for a later one", async () => {
    await db.insert(users).values(Array.from({ length: CUSTOMERS_PER_PAGE + 1 }, (_, i) => ({ email: `c${i}@x.com`, emailVerified: true })));
    expect(await listCustomers(db, { page: 2 }, everything)).toMatchObject({ page: 2, pages: 2, rows: [{}] });
    expect(await listCustomers(db, { page: 999_999_999 }, everything)).toMatchObject({ page: 2, pages: 2, rows: [{}] });
    expect(await listCustomers(db, { page: 5, q: "nobody" }, everything)).toMatchObject({ page: 1, pages: 1, rows: [] });
  });
  it("leaves team members out", async () => {
    await person("agent@x.com");
    await person("ann@x.com");
    await db.insert(agents).values({ email: "agent@x.com", role: "agent" });
    const { rows, total } = await listCustomers(db, {}, everything);
    expect(rows.map((row) => row.email)).toEqual(["ann@x.com"]);
    expect(total).toBe(1);
  });
});

describe("one customer", () => {
  it("lists their tickets, including contact-form ones sent from the same address", async () => {
    const ann = await person("ann@x.com");
    await mine.createTicket(db, ann, { topicId: null, subject: "Signed in", body: "B", priority: "normal", attachments: [] });
    await mine.createGuestTicket(db, { name: "Ann", email: "ann@x.com", body: "From the form" });
    const customer = await getCustomer(db, ann.id, everything);
    expect(customer?.history).toHaveLength(2);
  });
  it("shows an agent limited to assigned tickets only those, in the list too", async () => {
    const ann = await person("ann@x.com");
    await db.insert(agents).values({ email: "agent@x.com", role: "agent", scope: "assigned" });
    const ask = (subject: string) => mine.createTicket(db, ann, { topicId: null, subject, body: "B", priority: "normal", attachments: [] });
    await ask("Someone else's");
    await ask("Theirs");
    await db.update(tickets).set({ assignee: "agent@x.com" }).where(eq(tickets.subject, "Theirs"));
    const limited = { email: "agent@x.com", scope: "assigned" } as const;
    expect((await getCustomer(db, ann.id, limited))?.history.map((ticket) => ticket.subject)).toEqual(["Theirs"]);
    expect((await listCustomers(db, {}, limited)).rows.map((row) => [row.email, row.tickets])).toEqual([["ann@x.com", 1]]);
  });
  it("still lists a customer with no ticket the agent may see", async () => {
    const ann = await person("ann@x.com");
    await mine.createTicket(db, ann, { topicId: null, subject: "S", body: "B", priority: "normal", attachments: [] });
    const { rows } = await listCustomers(db, {}, { email: "agent@x.com", scope: "assigned" });
    expect(rows.map((row) => [row.email, row.tickets])).toEqual([["ann@x.com", 0]]);
  });
  it("is null for an unknown or malformed id", async () => {
    expect(await getCustomer(db, "11111111-1111-4111-8111-111111111111", everything)).toBeNull();
    expect(await getCustomer(db, "not-an-id", everything)).toBeNull();
  });
});

describe("blocking", () => {
  it("blocks, signs them out and records who did it", async () => {
    const ann = await person("ann@x.com");
    await db.insert(sessions).values({ userId: ann.id, token: "t", expiresAt: new Date(Date.now() + 1e6) });
    expect(await setBlocked(db, "admin@x.com", ann.id, true)).toEqual({ ok: true });
    expect(await isBlocked(db, "ann@x.com")).toBe(true);
    expect(await db.select().from(sessions)).toHaveLength(0);
    const [entry] = await db.select().from(auditLog);
    expect(entry).toMatchObject({ actor: "admin@x.com", action: "block customer", target: "ann@x.com" });
  });
  it("unblocks", async () => {
    const ann = await person("ann@x.com");
    await setBlocked(db, "admin@x.com", ann.id, true);
    await setBlocked(db, "admin@x.com", ann.id, false);
    expect(await isBlocked(db, "ann@x.com")).toBe(false);
    expect((await db.select().from(auditLog)).map((row) => row.action)).toEqual(["block customer", "unblock customer"]);
  });
  it("does nothing, and logs nothing, when already in that state", async () => {
    const ann = await person("ann@x.com");
    expect(await setBlocked(db, "admin@x.com", ann.id, false)).toEqual({ ok: true });
    expect(await db.select().from(auditLog)).toHaveLength(0);
  });
  it("refuses to block a team member", async () => {
    const agent = await person("agent@x.com");
    await db.insert(agents).values({ email: "agent@x.com", role: "agent" });
    expect(await setBlocked(db, "admin@x.com", agent.id, true)).toHaveProperty("error");
    expect(await isBlocked(db, "agent@x.com")).toBe(false);
  });
  it("reports a customer that is gone", async () => {
    expect(await setBlocked(db, "admin@x.com", "11111111-1111-4111-8111-111111111111", true)).toHaveProperty("error");
  });
  it("stops sign-in until unblocked", async () => {
    await auth.api.signUpEmail({ body: { name: "Ann", email: "ann@x.com", password: "correct-horse" } });
    const [ann] = await db.select().from(users);
    await db.update(users).set({ emailVerified: true }).where(eq(users.id, ann.id));
    await setBlocked(db, "admin@x.com", ann.id, true);
    await expect(auth.api.signInEmail({ body: { email: "Ann@X.com", password: "correct-horse" } })).rejects.toThrow(/blocked/);
    await setBlocked(db, "admin@x.com", ann.id, false);
    expect((await auth.api.signInEmail({ body: { email: "ann@x.com", password: "correct-horse" } })).user.email).toBe("ann@x.com");
  });
});
