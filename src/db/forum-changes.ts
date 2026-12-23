/** What signed-in people do on the forum. Every change checks that the ticket is still public. */
import { and, eq } from "drizzle-orm";
import type { Database } from "./client";
import { addReply, type Saved } from "./conversation";
import { tickets } from "./schema";
import { onForum } from "./scope";

/** Another customer's reply. Null when the ticket is not on the forum, or closed: the two look the same. */
export async function replyAsMember(
  db: Database,
  who: { id: string; name: string | null },
  id: number,
  body: string,
  parentId: number | null,
): Promise<Saved | null> {
  return db.transaction(async (tx) => {
    // Locked before it is checked, so the ticket cannot turn private in between.
    const [ticket] = await tx.select().from(tickets).where(and(eq(tickets.id, id), onForum())).for("update");
    if (!ticket) return null;
    return addReply(tx, ticket, { kind: "member", id: who.id, name: who.name || "Taskonomy user" }, body, null, parentId);
  });
}
