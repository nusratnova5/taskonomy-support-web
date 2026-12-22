/** Live messages for one chat. The owner is the signed-in customer or the visitor's cookie; the team asks for a chat by id. */
import { getDb } from "@/db/client";
import { messagesForOwner, ownerKey, type Owner } from "@/db/chats";
import { getSessionUser } from "@/lib/auth/session";
import { chatBus } from "@/lib/chat/bus";
import { sse } from "@/lib/chat/stream";
import { teamChatStream } from "@/lib/chat/team-routes";
import { readVisitorHash } from "@/lib/chat/visitor";

async function currentOwner(): Promise<Owner | null> {
  const user = await getSessionUser();
  if (user) return { userId: user.id };
  const visitorHash = await readVisitorHash();
  return visitorHash ? { visitorHash } : null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  // The team asks for a chat by id; a customer never names one.
  if (url.searchParams.has("chat")) return teamChatStream(request, Number(url.searchParams.get("chat")));
  const owner = await currentOwner();
  let cursor = Number(request.headers.get("last-event-id") ?? url.searchParams.get("after")) || 0;

  return sse(request, async (send) => {
    // Someone with no chat yet gets pings only; the page reconnects after their first message.
    if (!owner) return () => {};
    const db = getDb();
    const key = ownerKey(owner);
    let lastState = "";
    // One at a time, so two events in a row cannot send the same message twice.
    let queue = Promise.resolve();
    const flush = () =>
      (queue = queue.then(async () => {
        const { chat, messages } = await messagesForOwner(db, owner, cursor);
        for (const message of messages) {
          send({
            id: message.id,
            name: "message",
            data: { id: message.id, authorKind: message.authorKind, authorName: message.authorName, body: message.body, createdAt: message.createdAt },
          });
          cursor = message.id;
        }
        if (chat) {
          // Only what the customer may know: not who the chat is assigned to.
          const state = JSON.stringify({ status: chat.status, hasEmail: Boolean(chat.email) });
          if (state !== lastState) {
            lastState = state;
            send({ name: "chat", data: JSON.parse(state) });
          }
        }
      }).catch((error) => console.error("Could not read chat messages", error)));

    const release = chatBus().track(key);
    const unsubscribe = chatBus().subscribe(
      (event) => {
        if (event.owner === key) void flush();
      },
      () => void flush(),
    );
    // Listening first, then reading, so nothing falls between the two.
    await chatBus().ready();
    await flush();
    return () => {
      unsubscribe();
      release();
    };
  });
}
