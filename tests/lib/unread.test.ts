import { expect, it } from "vitest";
import { config } from "@/proxy";
import { badge, titleWithCount } from "@/lib/team/unread";

it("puts the number in front of the title, once", () => {
  expect(titleWithCount("Team inbox", 2)).toBe("(2) Team inbox");
  expect(titleWithCount("(2) Team inbox", 3)).toBe("(3) Team inbox");
  expect(titleWithCount("(99+) Team inbox", 0)).toBe("Team inbox");
  expect(titleWithCount("Team inbox", 0)).toBe("Team inbox");
  expect([titleWithCount("", 2), titleWithCount("(2)", 2)]).toEqual(["", ""]);
});

it("stops counting at 99", () => expect([badge(99), badge(100)]).toEqual(["99", "99+"]));

it("does not renew the sign-in when an open page asks by itself", () => {
  const runs = new RegExp(`^${config.matcher[0]}$`);
  expect([runs.test("/api/team/unread"), runs.test("/team/inbox")]).toEqual([false, true]);
});
