import { describe, expect, it } from "vitest";
import { menuGroups, PAGE_KEYS } from "@/lib/team/pages";

/** Each group as "Title: names". */
const menu = (admin: boolean, pages: readonly string[]) =>
  menuGroups(admin, pages).map((group) => `${group.title}: ${group.links.map((link) => link.label).join(", ")}`);

describe("the team menu", () => {
  it("groups the menu for an admin", () =>
    expect(menu(true, PAGE_KEYS)).toEqual([
      "Tickets: Inbox, Customers, Saved replies",
      "Website: Content, What's new",
      "Insights: Reports, Status",
      "Settings: Team, Limits",
    ]));

  it("shows an agent only what is open to them", () => {
    expect(menu(false, [])).toEqual(["Tickets: Inbox"]);
    expect(menu(false, ["reports"])).toEqual(["Tickets: Inbox", "Insights: Reports"]);
    expect(menu(false, PAGE_KEYS).join()).not.toContain("Settings");
  });
});
