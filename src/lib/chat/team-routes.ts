import "server-only";
import { chatForAgent } from "@/db/agent-chats";
import { listMessages } from "@/db/chats";
import { getDb } from "@/db/client";
import { chatBus } from "./bus";
import { sse } from "./stream";
import { currentAgent } from "./team-auth";

const notFound = () => new Response("Not found", { status: 404 });

/** One chat for the team. Looked at again on every event, so reassigning it away ends the stream. */
export async function teamChatStream(request: Request, id: number) {
  const agent = await currentAgent();
  const db = getDb();
  if (!agent || !Number.isInteger(id) || !(await chatForAgent(db, id, agent))) return notFound();
  let cursor = Number(request.headers.get("last-event-id")) || 0;

  return sse(request, async (send, close) => {
    let lastState = "";
    let queue = Promise.resolve();
    const flush = () =>
      (queue = queue.then(async () => {
        const chat = await chatForAgent(db, id, agent);
        if (!chat) return close();
        for (const message of await listMessages(db, id, cursor)) {
          send({
            id: message.id,
            name: "message",
            data: { id: message.id, authorKind: message.authorKind, authorName: message.authorName, body: message.body, createdAt: message.createdAt },
          });
          cursor = message.id;
        }
        const state = JSON.stringify({ status: chat.status, assignee: chat.assignee, name: chat.name, email: chat.email, ticketId: chat.ticketId });
        if (state !== lastState) {
          lastState = state;
          send({ name: "chat", data: JSON.parse(state) });
        }
      }).catch((error) => console.error("Could not read the chat", error)));
    const unsubscribe = chatBus().subscribe(
      (event) => {
        if (event.chatId === id) void flush();
      },
      () => void flush(),
    );
    await chatBus().ready();
    await flush();
    return unsubscribe;
  });
}

/** Tells the team's pages that a chat they may open changed. */
export async function teamListStream(request: Request) {
  const agent = await currentAgent();
  if (!agent) return notFound();
  const db = getDb();
  return sse(request, async (send) =>
    chatBus().subscribe(
      (event) => {
        chatForAgent(db, event.chatId, agent)
          .then((chat) => chat && send({ name: "chat", data: { chatId: event.chatId, kind: event.kind } }))
          .catch((error) => console.error("Could not check a chat event", error));
      },
      // Something may have changed while we were not listening: the page reads the list again.
      () => send({ name: "chat", data: { kind: "resync" } }),
    ),
  );
}
