import { describe, expect, it } from "vitest";
import { activityLine } from "@/lib/forum/activity";
import { groupReplies, repliesLabel } from "@/lib/forum/group";
import { publicName, publicStatus, repliesClosed } from "@/lib/forum/public";
import { forumHref, parseForum, ticketHref } from "@/lib/forum/query";
import { ago } from "@/lib/tickets/display";

const now = new Date("2026-12-23T12:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);

describe("public names", () => {
  it("shows a first name and one initial", () => {
    expect(publicName("Mavi Rahman", "customer")).toBe("Mavi R.");
    expect(publicName("  Mavi  ", "member")).toBe("Mavi");
    expect(publicName("mavi de la rosa", "customer")).toBe("mavi R.");
    expect(publicName("Nusrat Nova", "agent")).toBe("Nusrat N.");
    expect(publicName("Mavi 𝒜da", "customer")).toBe("Mavi 𝒜.");
  });
  it("never shows an email address, or an empty name", () => {
    for (const bad of [null, "", "   ", "ann@x.com", "Mavi ann@x.com", "Mavi＠x.com"]) {
      expect(publicName(bad, "customer")).toBe("Taskonomy user");
      expect(publicName(bad, "member")).toBe("Taskonomy user");
      expect(publicName(bad, "agent")).toBe("Taskonomy team");
    }
  });
  it("never lets a customer look like the team", () => {
    for (const posing of ["Taskonomy team", "taskonomy  TEAM", "Taskonomy", "TaskonomySupport", "Taskonomy Admin", "\u200bTaskonomy team", "Ｔaskonomy team"]) {
      expect(publicName(posing, "customer")).toBe("Taskonomy user");
      expect(publicName(posing, "member")).toBe("Taskonomy user");
    }
  });
  it("leaves the stand-in names whole", () => {
    expect(publicName("Taskonomy team", "agent")).toBe("Taskonomy team");
    expect(publicName("Taskonomy Team", "agent")).toBe("Taskonomy team");
    expect(publicName("Taskonomy user", "member")).toBe("Taskonomy user");
  });
});

describe("public status", () => {
  it("says what a reader needs to know", () => {
    expect(publicStatus({ status: "open", solvedAt: null })).toBe("open");
    expect(publicStatus({ status: "waiting", solvedAt: null })).toBe("answered");
    expect(publicStatus({ status: "solved", solvedAt: now })).toBe("solved");
    expect(publicStatus({ status: "closed", solvedAt: now })).toBe("solved");
    expect(publicStatus({ status: "closed", solvedAt: null })).toBe("closed");
  });
  it("closes replies seven days after solving, also before the daily tidy-up", () => {
    expect(repliesClosed({ status: "solved", solvedAt: daysAgo(6) }, now)).toBe(false);
    expect(repliesClosed({ status: "solved", solvedAt: daysAgo(8) }, now)).toBe(true);
    expect(repliesClosed({ status: "closed", solvedAt: null }, now)).toBe(true);
    expect(repliesClosed({ status: "open", solvedAt: null }, now)).toBe(false);
  });
});

describe("forum address", () => {
  it("ignores junk", () => {
    expect(parseForum({ status: "x", page: "-1", topic: "abc", sort: "z", q: ["a"] })).toEqual({ q: "", sort: "activity", page: 1 });
    expect(forumHref(parseForum({}))).toBe("/community");
  });
  it("keeps what was chosen", () => {
    const query = parseForum({ q: " a_b ", status: "answered", topic: "3", sort: "newest", page: "2" });
    expect(query).toEqual({ q: "a_b", status: "answered", topicId: 3, sort: "newest", page: 2 });
    expect(parseForum(Object.fromEntries(new URL(forumHref(query), "http://x").searchParams))).toEqual(query);
  });
  it("links to a ticket and to one reply", () => {
    expect(ticketHref({ id: 6, visibility: "public" })).toBe("/community/6");
    expect(ticketHref({ id: 6, visibility: "public" }, 12)).toBe("/community/6?reply=12#reply-12");
    expect(ticketHref({ id: 6, visibility: "private" }, 12)).toBe("/tickets/6?reply=12#reply-12");
  });
});

it("groups replies under their answer, in two levels", () => {
  const list = [[1, null], [2, 1], [3, 2], [4, null], [5, 1]].map(([id, parentId]) => ({ id: id!, parentId }));
  const ids = (sort: "latest" | "earliest") => groupReplies(list, sort).map((g) => [g.answer.id, g.replies.map((r) => r.id)]);
  expect(ids("latest")).toEqual([[4, []], [1, [2, 3, 5]]]);
  expect(ids("earliest")).toEqual([[1, [2, 3, 5]], [4, []]]);
});

it("tells the time the way people do", () => {
  const before = (minutes: number) => ago(new Date(now.getTime() - minutes * 60_000), now);
  expect([before(0), before(1), before(5), before(60), before(60 * 47), before(60 * 48)]).toEqual([
    "just now", "1 minute ago", "5 minutes ago", "1 hour ago", "1 day ago", "2 days ago",
  ]);
  expect(before(60 * 24 * 40)).toBe("13 Nov");
  expect(before(60 * 24 * 400)).toBe("18 Nov 2025");
});

it("counts only the replies that can still be read", () => {
  const read = { body: "Hi" };
  const removed = { body: null };
  expect(repliesLabel([read])).toBe("1 more message");
  expect(repliesLabel([read, removed, read])).toBe("2 more messages");
  expect(repliesLabel([removed])).toBe("1 removed message");
  expect(repliesLabel([removed, removed])).toBe("2 removed messages");
});

it("says in one line what happened last on a question", () => {
  const row = { askedBy: "Mavi R.", createdAt: daysAgo(3), topic: null, answered: null, replied: null };
  const team = { name: "Nusrat N.", at: daysAgo(2) };
  const other = { name: "Rafi H.", at: daysAgo(1) };
  expect(activityLine(row, now)).toBe("Asked by Mavi R. 3 days ago");
  expect(activityLine({ ...row, topic: "Workspace" }, now)).toBe("Asked by Mavi R. 3 days ago in Workspace");
  expect(activityLine({ ...row, answered: team }, now)).toBe("Nusrat N. answered 2 days ago");
  expect(activityLine({ ...row, answered: team, replied: other }, now)).toBe("Rafi H. replied 1 day ago");
  expect(activityLine({ ...row, answered: { ...team, at: now }, replied: other }, now)).toBe("Nusrat N. answered just now");
});
