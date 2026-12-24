import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { report, usualReply } from "@/db/reports";
import { removeMember, saveMember } from "@/db/team";
import { articleRatings, searchLog, ticketMessages, tickets } from "@/db/schema";
import { close, db, empty, setup } from "./helpers";
import { seed } from "./seed";

beforeAll(setup);
beforeEach(empty);
afterAll(close);
const hours = (n: number) => new Date(Date.now() - n * 3_600_000);

it("copes with no data at all", async () => {
  expect(await report(db, 30)).toMatchObject({ created: 0, open: 0, firstReplyHours: null, solveHours: null, rating: null, ratings: 0, noResults: [], guides: [] });
});

it("measures replies, solving, ratings and failed searches", async () => {
  const [ticket] = await db
    .insert(tickets)
    .values({ requesterEmail: "a@x.com", subject: "S", createdAt: hours(10), solvedAt: hours(4), status: "solved", rating: 4 })
    .returning();
  await db.insert(ticketMessages).values([
    { ticketId: ticket.id, authorKind: "agent", authorName: "A", body: "note", internal: true, createdAt: hours(9) },
    { ticketId: ticket.id, authorKind: "agent", authorName: "A", body: "reply", createdAt: hours(8) },
  ]);
  const { live } = await seed();
  await db.insert(articleRatings).values({ articleId: live.id, visitor: crypto.randomUUID(), helpful: false, comment: "No picture" });
  await db.insert(searchLog).values([{ query: "Payroll ", results: 0 }, { query: "payroll", results: 0 }, { query: "leave", results: 2 }]);
  const data = await report(db, 30);
  expect(data).toMatchObject({ created: 1, open: 0, rating: 4, ratings: 1, noResults: [{ query: "payroll", times: 2 }] });
  expect(data.firstReplyHours).toBeCloseTo(2, 1);
  expect(data.solveHours).toBeCloseTo(6, 1);
  expect(data.guides).toMatchObject([{ title: "Biometric attendance devices", helpful: 0, unhelpful: 1 }]);
  expect(data.comments).toMatchObject([{ comment: "No picture", title: "Biometric attendance devices" }]);
});

it("never leaves the team without an admin", async () => {
  await saveMember(db, "boss@x.com", "boss@x.com", "admin");
  expect(await removeMember(db, "boss@x.com", "boss@x.com")).toHaveProperty("error");
  expect(await saveMember(db, "boss@x.com", "Boss@X.com", "agent")).toHaveProperty("error");
  await saveMember(db, "boss@x.com", "two@x.com", "admin");
  expect(await removeMember(db, "two@x.com", "boss@x.com")).toEqual({ ok: true });
  expect(await removeMember(db, "two@x.com", "nobody@x.com")).toHaveProperty("error");
});

it("promises a reply time only when enough tickets were answered", async () => {
  const answered = async (count: number, after: number) => {
    for (let i = 0; i < count; i++) {
      const [ticket] = await db.insert(tickets).values({ requesterEmail: "a@x.com", subject: "S", createdAt: hours(200) }).returning();
      await db.insert(ticketMessages).values({ ticketId: ticket.id, authorKind: "agent", authorName: "A", body: "reply", createdAt: hours(200 - after) });
    }
  };
  await answered(4, 3);
  expect(await usualReply(db)).toBeNull();
  await answered(1, 3);
  expect(await usualReply(db)).toMatch(/^[34] hours$/);
  // Half of them slow: the promise follows the slow ones.
  await answered(5, 40);
  expect(await usualReply(db)).toBe("2 days");
});
