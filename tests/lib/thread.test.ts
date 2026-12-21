import { expect, it } from "vitest";
import { initials, layoutThread } from "@/lib/tickets/thread";

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 10, minute));
const msg = (id: number, authorKind: string, authorName: string, minute: number, internal = false) => ({ id, authorKind, authorName, internal, createdAt: at(minute) });

it("puts the reader's own side on the right", () => {
  const list = [msg(1, "customer", "Ann", 0), msg(2, "agent", "Me", 1)];
  expect(layoutThread(list, "team").map((b) => b.mine)).toEqual([false, true]);
  expect(layoutThread(list, "customer").map((b) => b.mine)).toEqual([true, false]);
});

it("groups a run from one person", () => {
  const list = [msg(1, "customer", "Ann", 0), msg(2, "customer", "Ann", 1), msg(3, "agent", "Me", 2)];
  expect(layoutThread(list, "team").map((b) => [b.first, b.last])).toEqual([[true, false], [false, true], [true, true]]);
});

it("starts a new group with a time after a long pause, and for a note", () => {
  const list = [msg(1, "agent", "Me", 0), msg(2, "agent", "Me", 40), msg(3, "agent", "Me", 41, true)];
  const laid = layoutThread(list, "team");
  expect(laid.map((b) => b.time)).toEqual([true, true, false]);
  expect(laid.map((b) => b.first)).toEqual([true, true, true]);
});

it("makes initials", () => {
  expect([initials("Casey Customer"), initials("ann@x.com"), initials("  ")]).toEqual(["CC", "A", "?"]);
});
