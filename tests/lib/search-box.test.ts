import { expect, it } from "vitest";
import { enterTarget, isCurrent, moveActive, opensSearch } from "@/lib/search/box";

it("moves through the results and back to the box", () => {
  expect(moveActive(-1, "ArrowDown", 3)).toBe(0);
  expect(moveActive(2, "ArrowDown", 3)).toBe(-1);
  expect(moveActive(-1, "ArrowUp", 3)).toBe(2);
  expect(moveActive(0, "ArrowUp", 3)).toBe(-1);
  expect(moveActive(-1, "ArrowDown", 0)).toBe(-1);
});

it("chooses where Enter goes", () => {
  const hits = [{ href: "/docs/a/b" }];
  expect(enterTarget({ active: 0, hits, composing: false })).toBe("/docs/a/b");
  // None chosen: the first result. No results: nowhere to go.
  expect(enterTarget({ active: -1, hits: [{ href: "/docs/a/b" }, { href: "/docs/c/d" }], composing: false })).toBe("/docs/a/b");
  expect(enterTarget({ active: -1, hits: [], composing: false })).toBeNull();
  expect(enterTarget({ active: 0, hits, composing: true })).toBeNull();
});

it("ignores an answer for text no longer in the box", () => {
  expect(isCurrent("time", "timer")).toBe(false);
  expect(isCurrent("timer", " timer ")).toBe(true);
});

it("opens from the platform shortcut, never while writing a longer text", () => {
  const meta = { key: "k", metaKey: true, ctrlKey: false };
  const ctrl = { key: "K", metaKey: false, ctrlKey: true };
  expect(opensSearch(meta, true, false)).toBe(true);
  expect(opensSearch(ctrl, true, false)).toBe(false);
  expect(opensSearch(ctrl, false, false)).toBe(true);
  expect(opensSearch(ctrl, false, true)).toBe(false);
  expect(opensSearch(meta, true, true)).toBe(false);
});
