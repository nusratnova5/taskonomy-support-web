import { slugify } from "./slug";

/** The "##" headings of a guide, for its contents list. */
export const headings = (markdown: string) =>
  [...markdown.matchAll(/^## (.+)$/gm)].map(([, text]) => ({ text: text.trim(), id: slugify(text) }));
