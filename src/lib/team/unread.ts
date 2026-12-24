/** A count small enough for the menu. */
export const badge = (count: number) => (count > 99 ? "99+" : String(count));

/** The page's title with the number of unread tickets in front: "(2) Team inbox". Takes away an older number first. */
export function titleWithCount(title: string, count: number): string {
  const plain = title.replace(/^\(\d+\+?\)( |$)/, "");
  // Between two pages the title is empty for a moment.
  return count > 0 && plain ? `(${badge(count)}) ${plain}` : plain;
}
