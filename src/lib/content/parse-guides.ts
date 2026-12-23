import { slugify } from "./slug";

export type ParsedTopic = {
  topic: string;
  guides: { slug: string; title: string; body: string }[];
};

/**
 * Reads "## Topic" and "### Guide" headings. An `<!-- id: x -->` comment sets the address.
 * Inside a guide, "####" is a main section, because "##" and "###" are taken.
 */
export function parseGuides(markdown: string): ParsedTopic[] {
  return markdown
    .split(/^## /m)
    .slice(1)
    .map((section) => {
      const [topic, ...guides] = section.split(/^### /m);
      return {
        topic: topic.trim(),
        guides: guides.map((guide) => {
          const [heading, ...rest] = guide.split("\n");
          const text = rest.join("\n");
          const id = text.match(/<!--\s*id:\s*([a-z0-9-]+)\s*-->/)?.[1];
          return {
            slug: id ?? slugify(heading),
            title: heading.trim(),
            body: text.replace(/<!--[\s\S]*?-->/g, "").replace(/^#### /gm, "## ").trim(),
          };
        }),
      };
    });
}
