import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { saveLimits } from "@/db/limits";
import { tickets, topics } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";

const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };
let signedIn: typeof ann | null = ann;
let forwarded = "1.2.3.4";
const told = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: () => {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": forwarded }) }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("@/db/client", async (original) => ({ ...(await original()), getDb: () => db }));
vi.mock("@/lib/auth/session", () => ({
  requireUser: async () => {
    if (!signedIn) throw new Error("redirect:/login");
    return signedIn;
  },
}));
vi.mock("@/lib/mail/notify", () => ({ tellCustomer: told, tellTeam: told, tellReply: told, tellAssignee: told, tellPreviousAssignee: told }));

const { submitTicket, submitReply } = await import("@/app/tickets/actions");
const { submitContact } = await import("@/app/contact/actions");

beforeAll(setup);
beforeEach(async () => {
  await empty();
  signedIn = ann;
  told.mockClear();
});
afterAll(close);

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};
const ticket = { subject: "S", body: "B", priority: "normal", workspace: "someone-elses" };

it("needs a signed-in customer", async () => {
  signedIn = null;
  await expect(submitTicket({}, form(ticket))).rejects.toThrow("redirect:/login");
  await expect(submitReply({}, form({ id: "1", body: "x" }))).rejects.toThrow("redirect:/login");
});

it("saves no workspace details, whatever the form sends", async () => {
  await expect(submitTicket({}, form(ticket))).rejects.toThrow("redirect:/tickets/");
  expect(await db.select().from(tickets)).toMatchObject([{ workspaceName: null, workspacePlan: null, workspaceRole: null, requesterId: ann.id }]);
  expect(told).toHaveBeenCalledTimes(2);
});

it("is private when the form says nothing or something odd", async () => {
  for (const visibility of [undefined, "", "x", "PUBLIC"]) {
    await expect(submitTicket({}, form({ ...ticket, ...(visibility !== undefined && { visibility }) }))).rejects.toThrow("redirect:/tickets/");
  }
  expect((await db.select().from(tickets)).map((t) => t.visibility)).toEqual(["private", "private", "private", "private"]);
});

it("opens a public ticket on the forum", async () => {
  await expect(submitTicket({}, form({ ...ticket, visibility: "public" }))).rejects.toThrow("redirect:/community/1?sent=1");
  expect(await db.select().from(tickets)).toMatchObject([{ visibility: "public" }]);
});

it("allows five public tickets a day, and private ones after that", async () => {
  for (let i = 0; i < 5; i++) await expect(submitTicket({}, form({ ...ticket, visibility: "public" }))).rejects.toThrow("redirect:/community/");
  expect(await submitTicket({}, form({ ...ticket, visibility: "public" }))).toEqual({ error: "You can open 5 public tickets a day. Send it privately to our team instead, or try again tomorrow." });
  await expect(submitTicket({}, form(ticket))).rejects.toThrow("redirect:/tickets/");
});

it("follows the limits an admin set for new tickets", async () => {
  await saveLimits(db, "boss@x.com", { publicTickets: { on: true, amount: 7 }, tickets: { on: true, amount: 8 } });
  for (let i = 0; i < 7; i++) await expect(submitTicket({}, form({ ...ticket, visibility: "public" }))).rejects.toThrow("redirect:/community/");
  expect(await submitTicket({}, form({ ...ticket, visibility: "public" }))).toEqual({ error: "You can open 7 public tickets a day. Send it privately to our team instead, or try again tomorrow." });
  await expect(submitTicket({}, form(ticket))).rejects.toThrow("redirect:/tickets/");
  expect(await submitTicket({}, form(ticket))).toEqual({ error: "You can open 8 tickets an hour. Please try again later." });
  await saveLimits(db, "boss@x.com", { tickets: { on: false } });
  await expect(submitTicket({}, form(ticket))).rejects.toThrow("redirect:/tickets/");
});

it("counts a refused ticket against neither limit", async () => {
  const open = (visibility: string) => submitTicket({}, form({ ...ticket, visibility }));
  await saveLimits(db, "boss@x.com", { publicTickets: { on: true, amount: 1 }, tickets: { on: true, amount: 2 } });
  await expect(open("public")).rejects.toThrow("redirect:/community/");
  for (let i = 0; i < 3; i++) expect(await open("public")).toEqual({ error: expect.stringContaining("Send it privately to our team instead") });
  // The way out that message offers has to work.
  await expect(open("private")).rejects.toThrow("redirect:/tickets/");

  await saveLimits(db, "boss@x.com", { publicTickets: { on: true, amount: 2 } });
  expect(await open("public")).toEqual({ error: "You can open 2 tickets an hour. Please try again later." });
  await saveLimits(db, "boss@x.com", { tickets: { on: false } });
  await expect(open("public")).rejects.toThrow("redirect:/community/");
});

const contact = (email: string, extra: Record<string, string> = {}) => submitContact({}, form({ name: "V", email, message: "Locked out", ...extra }));

it("ignores scripts that fill the hidden field", async () => {
  expect(await contact("v@x.com", { website: "spam" })).toMatchObject({ sent: 1 });
  expect(await db.select().from(tickets)).toHaveLength(0);
});

it("will not email one address over and over", async () => {
  for (let i = 0; i < 3; i++) expect(await contact("v@x.com")).toMatchObject({ sent: 1, message: expect.stringContaining("#") });
  expect(await contact("V+again@x.com")).toHaveProperty("error");
  expect(await db.select().from(tickets)).toHaveLength(3);
});

it("cannot be fooled by a made-up visitor address", async () => {
  const results = [];
  for (let i = 0; i < 6; i++) {
    forwarded = `10.0.0.${i}, 1.2.3.4`;
    results.push(await contact(`p${i}@x.com`));
  }
  expect(results[5]).toHaveProperty("error");
  forwarded = "1.2.3.4";
});

it("asks for another topic when the chosen one was deleted meanwhile", async () => {
  expect((await submitTicket({}, form({ ...ticket, topicId: "999" }))).error).toBe("That topic no longer exists. Choose another one.");
  expect(await db.select().from(tickets)).toHaveLength(0);
});

it("files a contact request under the topic chosen, if any", async () => {
  const [topic] = await db.insert(topics).values({ slug: "billing", title: "Billing", position: 9 }).returning();
  expect(await contact("a@x.com", { topicId: String(topic.id) })).toMatchObject({ sent: 1 });
  expect(await contact("b@x.com", { topicId: "" })).toMatchObject({ sent: 1 });
  expect((await contact("c@x.com", { topicId: "999" })).error).toBe("That topic no longer exists. Choose another one.");
  expect((await db.select().from(tickets).orderBy(tickets.id)).map((row) => row.topicId)).toEqual([topic.id, null]);
});

it("never cuts an emoji in half in the subject of a contact request", async () => {
  await submitContact({}, form({ name: "Eve", email: "eve@x.com", message: `${"a".repeat(79)}😀 more` }));
  const [saved] = await db.select().from(tickets);
  expect(saved.subject).toBe(`Contact form: ${"a".repeat(79)}`);
});

it("saves text without the NUL characters a script can send", async () => {
  await submitContact({}, form({ name: "E\0ve", email: "eve@x.com", message: "Hel\0lo" }));
  expect(await db.select().from(tickets)).toMatchObject([{ requesterName: "Eve", subject: "Contact form: Hello" }]);
});
