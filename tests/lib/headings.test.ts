import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Markdown } from "@/components/markdown";
import { headings } from "@/lib/content/headings";

const source = "## Set up **2FA**\n\n```\n## not a heading\n```\n\n## Again\n\n## Again\n\n## [Link](https://x.com) `code`\n\n## \u09ac\u09be\u0982\u09b2\u09be";

it("lists exactly the headings shown, with matching addresses", () => {
  const html = renderToStaticMarkup(createElement(Markdown, { source }));
  const shown = [...html.matchAll(/<h2 id="([^"]*)"/g)].map((m) => m[1]);
  expect(shown).toEqual(["set-up-2fa", "again", "again-2", "link-code", "\u09ac\u09be\u0982\u09b2\u09be"]);
  expect(headings(source).map((h) => h.id)).toEqual(shown);
});
