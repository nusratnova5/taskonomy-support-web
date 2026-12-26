/** The rules of the live search box, kept apart from the screen so they can be tested. */

/** -1 is the box itself; the results follow it in a circle. */
export function moveActive(active: number, key: "ArrowDown" | "ArrowUp", count: number): number {
  const places = count + 1;
  return ((active + 1 + (key === "ArrowDown" ? 1 : -1) + places) % places) - 1;
}

type Enter = { active: number; hits: { href: string }[]; composing: boolean };

/** The chosen result, or the first one when none is chosen. Nothing when there are no results. */
export function enterTarget({ active, hits, composing }: Enter): string | null {
  // Enter while an input method is composing only picks the characters.
  if (composing) return null;
  return hits[active]?.href ?? hits[0]?.href ?? null;
}

export const isCurrent = (responseQuery: string, boxValue: string) => responseQuery === boxValue.trim();

/** Browser only. */
export const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

export function opensSearch(
  event: { key: string; metaKey: boolean; ctrlKey: boolean },
  mac: boolean,
  inTextArea: boolean,
): boolean {
  // In a longer text these keys edit what is being written.
  if (inTextArea || event.key.toLowerCase() !== "k") return false;
  return mac ? event.metaKey : event.ctrlKey;
}
