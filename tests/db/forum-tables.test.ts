import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { messageLikes, ticketMessages, tickets, users } from "@/db/schema";
import * as mine from "@/db/tickets";
import { close, db, empty, setup } from "./helpers";

const ann = { id: "11111111-1111-4111-8111-111111111111", email: "ann@x.com", name: "Ann" };
const input = { topicId: null, subject: "S", body: "B", priority: "normal" as const, attachments: [] };

beforeAll(setup);
beforeEach(async () => {
  await empty();
  await db.insert(users).values(ann);
});
afterAll(close);

/** Postgres's own reason is inside the error Drizzle throws. */
const reason = (work: Promise<unknown>) => work.then(() => "saved", (error) => String(error.cause ?? error));
const firstMessage = async (ticketId: number) => (await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, ticketId)))[0];

it("is private unless told otherwise", async () => {
  expect((await mine.createTicket(db, ann, input)).visibility).toBe("private");
  expect((await mine.createTicket(db, ann, { ...input, visibility: "public" })).visibility).toBe("public");
  expect((await mine.createGuestTicket(db, { name: "V", email: "v@x.com", body: "B" })).visibility).toBe("private");
  expect((await mine.listMyTickets(db, ann.id, 1)).active.map((t) => t.visibility).sort()).toEqual(["private", "public"]);
});

it("refuses a public ticket without an account", async () => {
  expect(await reason(db.insert(tickets).values({ requesterEmail: "v@x.com", subject: "S", visibility: "public" }))).toContain("tickets_public_owner_check");
});

it("refuses a visibility it does not know", async () => {
  await mine.createTicket(db, ann, input);
  expect(await reason(db.execute(sql`update tickets set visibility = 'hidden'`))).toContain("tickets_visibility_check");
});

it("refuses a parent from another ticket", async () => {
  const one = await firstMessage((await mine.createTicket(db, ann, input)).id);
  const other = await mine.createTicket(db, ann, input);
  const reply = { ticketId: other.id, authorKind: "customer" as const, authorName: "Ann", body: "x", parentId: one.id };
  expect(await reason(db.insert(ticketMessages).values(reply))).toContain("ticket_messages_parent_fk");
});

it("counts one like per person", async () => {
  const message = await firstMessage((await mine.createTicket(db, ann, input)).id);
  await db.insert(messageLikes).values({ messageId: message.id, userId: ann.id });
  expect(await reason(db.insert(messageLikes).values({ messageId: message.id, userId: ann.id }))).toContain("message_likes");
});

it("records who wrote the first message", async () => {
  expect((await firstMessage((await mine.createTicket(db, ann, input)).id)).authorId).toBe(ann.id);
});
