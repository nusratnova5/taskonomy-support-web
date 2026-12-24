import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { TopicLinks } from "@/components/topic-links";

it("gives the home page one link per topic and no guide list", () => {
  const guides = (count: number) => Array.from({ length: count }, (_, i) => ({ slug: `g${i}`, title: `Guide ${i}` }));
  const html = renderToStaticMarkup(<TopicLinks topics={[{ slug: "a", title: "A", guides: guides(1) }, { slug: "b", title: "B", guides: guides(4) }]} />);
  expect([...html.matchAll(/href="([^"]*)"/g)].map((match) => match[1])).toEqual(["/docs/a", "/docs/b"]);
  expect(html).toContain("1 guide<");
  expect(html).toContain("4 guides<");
  expect(html).not.toContain("Guide 0");
});

it("starts the breadcrumb at Guides", () => {
  for (const page of ["src/app/docs/[topic]/page.tsx", "src/app/docs/[topic]/[guide]/page.tsx"]) {
    const source = readFileSync(page, "utf8");
    expect(source).toContain('{ href: "/docs", label: "Guides" }');
    expect(source).not.toContain('label: "Support"');
  }
});
