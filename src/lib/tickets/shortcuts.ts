const KEYS = { j: "next", k: "previous", r: "reply", n: "note", "/": "search" } as const;

type Shortcut = (typeof KEYS)[keyof typeof KEYS];

export function shortcut(key: string, typing: boolean, modified: boolean): Shortcut | null {
  return typing || modified ? null : (KEYS[key as keyof typeof KEYS] ?? null);
}

/** As listed in the account menu. */
export const SHORTCUTS: [keys: string, does: string][] = [
  ["J", "Next ticket"],
  ["K", "Previous ticket"],
  ["R", "Write a reply"],
  ["N", "Write a team note"],
  ["/", "Search tickets"],
  ["Esc", "Close the open ticket"],
  ["Ctrl or ⌘ + Enter", "Send"],
];
