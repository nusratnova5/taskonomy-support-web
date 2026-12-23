import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/team/inbox" }));

const { Rail } = await import("@/components/inbox/rail");
const { Sidebar } = await import("@/components/docs/sidebar");
const { menuGroups } = await import("@/lib/team/pages");

/** The classes of everything around the drawer. */
function around(element: ReactElement) {
  const before = renderToStaticMarkup(element).split("<dialog")[0];
  const open: string[] = [];
  for (const [tag, close, name] of before.matchAll(/<(\/?)([a-z]+)[^>]*>/g)) {
    if (close) open.pop();
    else if (!tag.endsWith("/>") && !["input", "img", "br"].includes(name)) open.push(/class="([^"]*)"/.exec(tag)?.[1] ?? "");
  }
  return open.join(" ");
}

// Hidden with its button, an open drawer would vanish when a phone is turned, and still block the page.
it.each([
  ["the team menu", <Rail key="rail" groups={menuGroups(false, [])} />],
  ["the docs menu", <Sidebar key="docs" topics={[]} />],
])("keeps %s in view when the screen gets wider", (_, element) => expect(around(element)).not.toMatch(/\b(md|lg):hidden\b/));
