import { clip } from "@/lib/text";

/** The first sentence or two of a guide's text, with no marks, for a line under its title. */
export function intro(markdown: string, max = 140): string {
  for (const block of markdown.split(/\n\s*\n/)) {
    const text = block.trim();
    // Headings, pictures, tables, lists, quotes and notes are not the opening words.
    if (!text || /^(#|!\[|\||>|<|[-*+]\s|\d+\.\s)/.test(text)) continue;
    const plain = text
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[*_`]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (plain.length <= max) return plain;
    // Stops at the end of a sentence if one fits, otherwise at a word.
    const cut = clip(plain, max);
    const sentence = cut.match(/^.*[.!?](?=\s)/)?.[0];
    return sentence && sentence.length > max / 4 ? sentence : `${cut.replace(/\s+\S*$/, "")}…`;
  }
  return "";
}
