import { expect, it } from "vitest";
import { age, describeActivity } from "@/lib/tickets/display";
import { shortcut } from "@/lib/tickets/shortcuts";

it("maps the keys", () => {
  expect(["j", "k", "r", "n", "/", "x"].map((key) => shortcut(key, false, false))).toEqual(["next", "previous", "reply", "note", "search", null]);
});

it("stays out of the way while typing or with a modifier", () => {
  expect(shortcut("r", true, false)).toBeNull();
  expect(shortcut("r", false, true)).toBeNull();
});

it("shortens how long ago", () => {
  const now = new Date("2026-03-01T12:00:00Z");
  const ago = (ms: number) => age(new Date(now.getTime() - ms), now);
  expect([ago(5_000), ago(5 * 60_000), ago(3 * 3_600_000), ago(2 * 86_400_000), ago(40 * 86_400_000)]).toEqual(["now", "5m", "3h", "2d", "20 Jan"]);
});

it("says what happened in plain words", () => {
  expect(describeActivity("ticket: reply")).toBe("replied");
  expect(describeActivity("ticket: note")).toBe("added a team note");
  expect(describeActivity("ticket: assignee a@x.com")).toBe("assigned to a@x.com");
  expect(describeActivity("ticket: assignee none")).toBe("unassigned");
  expect(describeActivity("ticket: status waiting")).toBe("set status to Waiting for customer");
  expect(describeActivity("ticket: priority urgent")).toBe("set priority to Urgent");
  expect(describeActivity("ticket: topicId 3")).toBe("changed the topic");
  expect(describeActivity("ticket: tag billing")).toBe("added tag billing");
  expect(describeActivity("ticket: untag billing")).toBe("removed tag billing");
});
