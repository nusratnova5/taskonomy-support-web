import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { housekeeping } from "@/db/housekeeping";
import { attachments, chatMessages, chats, searchLog, sessions, tickets, users, verifications } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";

beforeAll(setup);
beforeEach(empty);
afterAll(close);

it("removes only what is old", async () => {
  const old = new Date(Date.now() - 100 * 86_400_000);
  const id = "11111111-1111-4111-8111-111111111111";
  await db.insert(searchLog).values([{ query: "old", results: 0, createdAt: old }, { query: "new", results: 0 }]);
  await db.insert(attachments).values({ id, uploader: id, fileName: "a", contentType: "application/pdf", size: 1, createdAt: old });
  expect(await housekeeping(db)).toEqual([id]);
  expect((await db.select().from(searchLog)).map((r) => r.query)).toEqual(["new"]);
});

it("removes expired sessions and reset links, and keeps live ones", async () => {
  const past = new Date(Date.now() - 1000);
  const later = new Date(Date.now() + 60_000);
  const [user] = await db.insert(users).values({ email: "a@x.com" }).returning();
  await db.insert(sessions).values([
    { userId: user.id, token: "old", expiresAt: past },
    { userId: user.id, token: "live", expiresAt: later },
  ]);
  await db.insert(verifications).values([
    { identifier: "old", value: "1", expiresAt: past },
    { identifier: "live", value: "2", expiresAt: later },
  ]);
  await housekeeping(db);
  expect((await db.select().from(sessions)).map((r) => r.token)).toEqual(["live"]);
  expect((await db.select().from(verifications)).map((r) => r.identifier)).toEqual(["live"]);
});

it("deletes chats nobody needed after 30 days, and keeps the ones that matter", async () => {
  const day = 86_400_000;
  const [ticket] = await db.insert(tickets).values({ requesterEmail: "a@x.com", subject: "S" }).returning();
  const make = async (tag: string, daysAgo: number, status: "ai" | "closed" | "waiting_team" | "team", ticketId: number | null = null) => {
    const [chat] = await db
      .insert(chats)
      .values({ visitorHash: tag, status, ticketId, lastMessageAt: new Date(Date.now() - daysAgo * day) })
      .returning();
    await db.insert(chatMessages).values({ chatId: chat.id, authorKind: "customer", authorName: "V", body: tag });
  };
  await make("ai-old", 31, "ai");
  await make("closed-old", 40, "closed");
  await make("ai-recent", 29, "ai");
  await make("ticket-old", 90, "closed", ticket.id);
  await make("waiting-old", 90, "waiting_team");
  await make("team-old", 90, "team");
  await housekeeping(db);
  expect((await db.select().from(chats)).map((c) => c.visitorHash).sort()).toEqual(["ai-recent", "team-old", "ticket-old", "waiting-old"]);
  expect((await db.select().from(chatMessages)).map((m) => m.body).sort()).toEqual(["ai-recent", "team-old", "ticket-old", "waiting-old"]);
});
