import { expect, it } from "vitest";
import { filterGroups, inboxHref, parseInbox } from "@/lib/tickets/inbox";

const plain = { view: "open", q: "", sort: "activity", page: 1 };

it("falls back to the default view for a junk address", () => {
  expect(parseInbox({})).toEqual(plain);
  expect(parseInbox({ view: "x", page: "-1", tag: "abc", topic: "1e9", status: "gone", sort: "?", q: ["a", "b"] })).toEqual(plain);
});

it("reads every setting", () => {
  expect(parseInbox({ view: "mine", q: "  hi ", status: "waiting", priority: "urgent", topic: "2", assignee: "none", tag: "3", sort: "newest", page: "2" })).toEqual(
    { view: "mine", q: "hi", status: "waiting", priority: "urgent", topicId: 2, assignee: "none", tagId: 3, sort: "newest", page: 2 },
  );
});

it("writes only what differs from the default", () => {
  expect(inboxHref(parseInbox({}))).toBe("/team/inbox");
  expect(inboxHref({ view: "mine", q: "a b", tagId: 3, page: 1 }, 7)).toBe("/team/inbox/7?view=mine&q=a+b&tag=3");
});

it("drops null bytes, which the database cannot take", () => {
  expect(parseInbox({ q: "a\0b", assignee: "x\0" })).toMatchObject({ q: "ab", assignee: "x" });
});

it("keeps the choice of public or private, and drops anything else", () => {
  expect(parseInbox({ visibility: "public" })).toEqual({ ...plain, visibility: "public" });
  expect(parseInbox({ visibility: "x" })).toEqual(plain);
  expect(inboxHref(parseInbox({ visibility: "private" }))).toBe("/team/inbox?visibility=private");
});

it("shows three filters and keeps the rest one click away", () =>
  expect(filterGroups(parseInbox({}))).toEqual({ main: ["priority", "assignee", "sort"], more: ["topic", "tag", "visibility"], used: 0 }));

it("still shows what an old link filters by", () =>
  expect(filterGroups(parseInbox({ status: "solved", tag: "3" }))).toEqual({ main: ["status", "priority", "assignee", "sort"], more: ["topic", "tag", "visibility"], used: 1 }));
