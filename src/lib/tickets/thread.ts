/** How a conversation is laid out as chat bubbles. */
type Message = { authorKind: string; authorName: string; internal: boolean; createdAt: Date };

const PAUSE = 30 * 60_000;

export function layoutThread<M extends Message>(messages: M[], viewer: "team" | "customer") {
  const own = viewer === "team" ? "agent" : "customer";
  const joined = (a: M | undefined, b: M | undefined) =>
    !!a && !!b && a.authorKind === b.authorKind && a.authorName === b.authorName && a.internal === b.internal && b.createdAt.getTime() - a.createdAt.getTime() < PAUSE;
  return messages.map((message, i) => ({
    message,
    mine: message.authorKind === own,
    first: !joined(messages[i - 1], message),
    last: !joined(message, messages[i + 1]),
    time: i === 0 || message.createdAt.getTime() - messages[i - 1].createdAt.getTime() >= PAUSE,
  }));
}

export function initials(name: string) {
  const words = name.trim().split("@")[0].split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0].toUpperCase()).join("") || "?";
}
