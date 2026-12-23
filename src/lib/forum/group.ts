type Item = { id: number; parentId: number | null };

/** The answer at the top of the chain a reply belongs to. */
function topOf<T extends Item>(item: T, byId: Map<number, T>): T {
  let top = item;
  while (top.parentId !== null && byId.has(top.parentId)) top = byId.get(top.parentId)!;
  return top;
}

/** `list` is oldest first. Two levels: however deep a reply is, it sits under its answer, in the order written. */
export function groupReplies<T extends Item>(list: T[], sort: "latest" | "earliest"): { answer: T; replies: T[] }[] {
  const byId = new Map(list.map((item) => [item.id, item]));
  const groups = new Map<number, { answer: T; replies: T[] }>();
  for (const item of list) {
    const answer = topOf(item, byId);
    if (answer === item) groups.set(item.id, { answer, replies: [] });
    else groups.get(answer.id)?.replies.push(item);
  }
  const ordered = [...groups.values()];
  return sort === "latest" ? ordered.reverse() : ordered;
}
