/** Keeps letters of any language, unlike page addresses. */
export const anchor = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || "section";

/** Repeated headings become "again", "again-2". */
export function anchorer() {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = anchor(text);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  };
}

/** The "##" headings of a guide as shown, for its contents list. */
export function headings(markdown: string) {
  const id = anchorer();
  const prose = markdown.replace(/^(```|~~~)[\s\S]*?^\1\s*$/gm, "");
  return [...prose.matchAll(/^## (.+)$/gm)].map(([, line]) => {
    const text = line.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`~]/g, "").trim();
    return { text, id: id(text) };
  });
}
