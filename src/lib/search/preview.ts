/** What the database puts around each word it found. Characters nobody types. */
export const START = "\uE000";
export const STOP = "\uE001";

export type Piece = { text: string; match: boolean };

const MAX = 180;
const MARKS = new RegExp(`[${START}${STOP}]`, "g");
const FOUND = new RegExp(`${START}[^${STOP}]*${STOP}`, "g");

/** How many different words were found in it. "Timer" and "timers" are one. */
const words = (text: string) => {
  const found = (text.match(FOUND) ?? []).map((word) => word.replace(MARKS, "").toLowerCase()).sort();
  return found.filter((word, index) => index === 0 || !word.startsWith(found[index - 1])).length;
};

/** One line of Markdown as people read it: no list number, and a table row's cells side by side. */
const clean = (line: string) =>
  line
    .replace(/^[\s#]*(\d+\.\s|-\s)?/, "")
    .split("|")
    .map((cell) => cell.replace(/\s+/g, " ").trim())
    .filter((cell) => /[\p{L}\p{N}]/u.test(cell))
    .join(" · ");

/** The first of the lines with the most words found, or the first line of all. */
const best = (lines: string[]) => lines.reduce((top, line) => (words(line) > words(top) ? line : top), lines[0] ?? "");

/** At most `MAX` characters, cut between words, with the first word found still in it. */
function cut(text: string): string {
  const at = text.indexOf(START);
  const from = at > MAX - 40 ? text.indexOf(" ", at - 60) + 1 : 0;
  const rest = text.slice(from);
  let shown = rest;
  if (rest.length > MAX) {
    const end = rest.lastIndexOf(" ", MAX);
    shown = `${rest.slice(0, end > 0 ? end : MAX).replace(/[\s.,;:]+$/, "")}…`;
  }
  return `${from ? "… " : ""}${shown}`;
}

/** The part of a text to show under a search result: from the start of the sentence that answers best. */
export function preview(marked: string): Piece[] {
  const lines = marked.split("\n");
  const isHeading = (line: string) => line.trimStart().startsWith("#");
  // Headings go last, so one is shown only when nothing under it was found.
  const inOrder = [...lines.filter((line) => !isHeading(line)), ...lines.filter(isHeading)];
  const line = best(inOrder.map(clean).filter(Boolean));
  const sentences = line.split(/(?<=[.!?]["'”’)]?)\s+/);
  const shown = cut(sentences.slice(Math.max(0, sentences.indexOf(best(sentences)))).join(" "));

  return shown
    .split(new RegExp(`(${START}[^${STOP}]*${STOP}?)`))
    .filter(Boolean)
    .map((text) => ({ text: text.replace(MARKS, ""), match: text.startsWith(START) }));
}
