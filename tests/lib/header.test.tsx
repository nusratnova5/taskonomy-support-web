import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({ usePathname: () => "/faq", useRouter: () => ({}) }));
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => null, getSessionRole: async () => null }));
vi.mock("@/lib/auth/actions", () => ({ signOut: async () => {} }));

const { SiteHeader } = await import("@/components/site-header");

/** What a visitor sees before anything is known about them. */
const page = renderToStaticMarkup(<SiteHeader />);
const [desktop, phone] = page.split('aria-label="Menu"');
const hrefs = (html: string) => [...html.matchAll(/<a[^>]*href="([^"]*)"/g)].map((match) => match[1]);

it("goes from the logo to what to read, search, then the way to reach us and to sign in", () => {
  const order = [">Support<", ">Docs<", ">FAQ<", ">Community<", 'aria-label="Search"', 'aria-label="Switch theme"', ">Contact us<", ">Sign in<"];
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
