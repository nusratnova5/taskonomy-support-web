/** What the buttons above a text box do to the text. */

export type Mark = "bold" | "heading" | "list" | "steps" | "link";
type Edit = { text: string; from: number; to: number };

const SAMPLE: Record<Mark, string> = { bold: "bold text", heading: "Heading", list: "List item", steps: "First step", link: "link text" };
const LINE: Partial<Record<Mark, (index: number) => string>> = { heading: () => "## ", list: () => "- ", steps: (index) => `${index + 1}. ` };

/** Marks what is selected, or adds an example to type over. Returns what should be selected after. */
export function mark(kind: Mark, { text, from, to }: Edit): Edit {
  const chosen = text.slice(from, to) || SAMPLE[kind];
  const start = LINE[kind];
  if (!start) {
    const [open, close] = kind === "bold" ? ["**", "**"] : ["[", "](https://)"];
    const at = from + open.length;
    return { text: text.slice(0, from) + open + chosen + close + text.slice(to), from: at, to: at + chosen.length };
  }
  // Whole lines, so a half-selected line is not cut in two.
  const lineStart = text.lastIndexOf("\n", from - 1) + 1;
  const after = text.indexOf("\n", to);
  const lineEnd = after < 0 ? text.length : after;
  const lines = (text.slice(lineStart, lineEnd) || SAMPLE[kind]).split("\n");
  const marked = lines.map((line, index) => start(index) + line).join("\n");
  const at = lineStart + start(0).length;
  return { text: text.slice(0, lineStart) + marked + text.slice(lineEnd), from: at, to: lineStart + marked.length };
}

/** Puts a picture on a line of its own. The words in it are read aloud to people who cannot see it. */
export function withPicture({ text, from, to }: Edit, url: string): Edit {
  const before = text.slice(0, from).replace(/\n*$/, "");
  const open = `${before ? `${before}\n\n` : ""}![`;
  const about = "Describe the picture";
  return { text: `${open}${about}](${url})\n\n${text.slice(to).replace(/^\n+/, "")}`, from: open.length, to: open.length + about.length };
}
