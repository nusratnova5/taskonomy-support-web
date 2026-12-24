import { isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({ usePathname: () => "/faq", useRouter: () => ({}) }));
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => null, getSessionRole: async () => null }));
vi.mock("@/lib/auth/actions", () => ({ signOut: async () => {} }));
vi.mock("@/lib/content/cached", () => ({ navTopics: vi.fn(async () => [{ slug: "time", title: "Time", guides: [] }, { slug: "people", title: "People", guides: [] }]) }));

const { SiteHeader } = await import("@/components/site-header");
const { Topics } = await import("@/components/docs/topics-menu");
const { navTopics } = await import("@/lib/content/cached");

/** What a visitor sees before anything is known about them. */
const page = renderToStaticMarkup(<SiteHeader />);
const [desktop, phone] = page.split('aria-label="Menu"');
const hrefs = (html: string) => [...html.matchAll(/<a[^>]*href="([^"]*)"/g)].map((match) => match[1]);

it("goes from the logo to what to read, search, then the way to reach us", () => {
  const order = [">Support<", ">Guides<", ">FAQ<", ">Community<", 'aria-label="Search"', 'aria-label="Switch theme"', ">Sign in<", ">Get help<"];
  const places = order.map((part) => desktop.indexOf(part));
  expect(places).not.toContain(-1);
  expect(places).toEqual(places.toSorted((a, b) => a - b));
});

it("shows the same links on a phone", () => {
  for (const href of ["/docs", "/faq", "/community", "/contact", "/login"]) {
    expect(hrefs(desktop)).toContain(href);
    expect(hrefs(phone)).toContain(href);
  }
});

it("leaves out what belongs in the footer", () => {
  expect(page).not.toMatch(/Open Taskonomy|What&#x27;s new|href="[^"]*status/);
});

it("lists the topics under Guides, which is one plain link without an arrow", async () => {
  const menu = (await Topics()) as ReactNode;
  expect(isValidElement(menu)).toBe(true);
  const html = renderToStaticMarkup(menu);
  expect(html).toMatch(/<a[^>]*href="\/docs"[^>]*>Guides<\/a>/);
  expect(hrefs(html)).toEqual(["/docs", "/docs/time", "/docs/people", "/docs"]);
});

it("keeps Guides as a link when the topics cannot be read", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(navTopics).mockRejectedValueOnce(new Error("down"));
  expect(hrefs(renderToStaticMarkup((await Topics()) as ReactNode))).toEqual(["/docs"]);
});
