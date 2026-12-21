const KEYS = { j: "next", k: "previous", r: "reply", n: "note", "/": "search" } as const;

export type Shortcut = (typeof KEYS)[keyof typeof KEYS];

export function shortcut(key: string, typing: boolean, modified: boolean): Shortcut | null {
  return typing || modified ? null : (KEYS[key as keyof typeof KEYS] ?? null);
}
