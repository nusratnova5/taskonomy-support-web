import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { field, selectFace } from "@/components/form-styles";
import { ResultRow } from "@/components/search/result-row";
import { duration } from "@/lib/dates";
import { preview, START, STOP } from "@/lib/search/preview";

const read = (file: string) => readFileSync(file, "utf8");
const css = read("src/app/globals.css");

it("makes a guide's section headings clearly larger than its text", () => {
  expect(css).toMatch(/^\.prose-content h2 \{ font-size: 1\.375rem;/m);
  // Inside an update or an answer, a heading must not outgrow the 17px title above it.
  expect(css).toMatch(/^:is\(\.changelog-entry, \.fold\) \.prose-content h2 \{ font-size: 1\.0625rem;/m);
});

// --input has 3:1 contrast in both themes; --border is only for decoration.
it("draws every field with a border people can see", () => {
  for (const style of [field, selectFace]) {
    expect(style).toMatch(/(^| )border-input( |$)/);
    expect(style).not.toMatch(/(^| )border-border( |$)/);
  }
  for (const file of ["src/components/limits/limit-row.tsx", "src/components/search/search-box.tsx"]) {
    expect(read(file)).toMatch(/rounded-(field|panel) border border-input bg-surface/);
  }
});

it("keeps the header in view without covering what a link leads to", () => {
  const header = read("src/components/site-header.tsx");
  expect(header).toMatch(/<header [^>]*className="sticky top-0 [^"]*bg-background/);
  expect(header).toContain('viewTransitionName: "site-header"');
  expect(css).toMatch(/scroll-padding-top: 4\.5rem/);
  // A pinned menu taller than a turned phone has to scroll by itself.
  expect(read("src/components/mobile-menu.tsx")).toMatch(/fixed inset-x-0 [^"]*bottom-0[^"]* overflow-y-auto/);
});

it("starts every docs page with its title, then the bar to other guides and sections", () => {
  for (const page of ["page.tsx", "[topic]/page.tsx", "[topic]/[guide]/page.tsx"]) {
    const source = read(`src/app/docs/${page}`);
    expect(source).toContain("<DocLayout");
    // The landing page draws its own header from the shared title style; the others use DocHeader.
    expect(source).toMatch(/<DocHeader|DOC_TITLE/);
  }
  // The frame puts the title first, then the bar, then the contents list, then the text.
  const frame = read("src/components/docs/doc-layout.tsx");
  const order = ["{header}", "<DocsBar", "<Toc", "{children}"].map((part) => frame.indexOf(part));
  expect(order).not.toContain(-1);
  expect(order).toEqual(order.toSorted((a, b) => a - b));
});

it("keeps the lines of What's new short", () => {
  for (const page of ["changelog"]) expect(read(`src/app/${page}/page.tsx`)).toContain('<section className="max-w-3xl">');
});

const marked = (text: string) => text.replaceAll("[", START).replaceAll("]", STOP);
const plain = (text: string) => preview(marked(text)).map((piece) => (piece.match ? `[${piece.text}]` : piece.text)).join("");

it("starts a search preview at a sentence and marks the words found", () => {
  expect(plain("## Set up\n\nOpen the app. Select the [timer] to start. Stop it later.")).toBe("Select the [timer] to start. Stop it later.");
  expect(plain("1. Open **Settings**.\n2. Add a [passkey].")).toBe("Add a [passkey].");
  // Nothing found in the text, only in the title: the start of the text.
  expect(plain("## Set up\n\nOpen the app.")).toBe("Open the app.");
  expect(plain("## Your [passkey]")).toBe("Your [passkey]");
  expect(plain("| Problem | Fix |\n| --- | --- |\n| Lost [phone] | Use a code |")).toBe("Lost [phone] · Use a code");
  expect(plain("")).toBe("");
});

it("prefers the sentence with the most of the words searched for", () =>
  expect(plain("A [team] is a group. Add someone to a [team] in [settings].")).toBe("Add someone to a [team] in [settings]."));

it("counts two forms of a word once, so the first sentence wins", () =>
  expect(plain("Enter your [password]. The new [passwords] do not match the old [password].")).toBe("Enter your [password]. The new [passwords] do not match the old [password]."));

it("cuts a long preview between words, with the match still in it", () => {
  const long = `${"word ".repeat(80)}[timer] ${"more ".repeat(80)}`;
  const shown = plain(long);
  expect(shown).toMatch(/^… word/);
  expect(shown).toMatch(/more…$/);
  expect(shown).toContain("[timer]");
  expect(shown.length).toBeLessThan(220);
});

it("shows what a preview matched, and nothing as HTML", () => {
  const hit = { kind: "guide", title: "T", href: "/", topic: "Time", snippet: [{ text: "<b>a</b> ", match: false }, { text: "timer", match: true }] } as const;
  const html = renderToStaticMarkup(createElement(ResultRow, { hit: { ...hit, snippet: [...hit.snippet] }, snippet: true }));
  expect(html).toMatch(/<mark[^>]*>timer<\/mark>/);
  expect(html).not.toContain("<b>");
});

it("separates table rows with one line, and lines up their headings", () => {
  expect(css).toMatch(/^\.prose-content th, \.prose-content td \{ border-bottom: 1px solid var\(--border\);[^}]*text-align: start/m);
});

it("fits pictures in guides to the text", () => expect(css).toMatch(/^\.prose-content img \{ [^}]*max-width: 100%/m));

it("says short times in minutes", () => {
  expect(duration(null)).toBe("No data");
  expect(duration(0)).toBe("Under 1 minute");
  expect(duration(1 / 60)).toBe("1 minute");
  expect(duration(0.04)).toBe("2 minutes");
  expect(duration(0.999)).toBe("1 hour");
  expect(duration(1.52)).toBe("1.5 hours");
  expect(duration(47.96)).toBe("2 days");
  expect(duration(24 * 3.25)).toBe("3.3 days");
});

it("keeps ticket details in the inbox at a readable size", () => {
  for (const file of ["src/components/inbox/bulk-list.tsx", "src/components/conversation.tsx"]) expect(read(file)).not.toContain("text-2xs");
});
it("names the ticket actions on every screen", () => expect(read("src/components/inbox/controls.tsx")).not.toMatch(/ToolName|sm:sr-only/));
