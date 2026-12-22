/** Team access to chats. Callers must have checked that the actor is an agent. */
import { and, desc, eq, ne, sql, type SQL } from "drizzle-orm";
import { listMessages, notifyChat, postMessage, type Chat, type ChatMessage } from "./chats";
import type { Database } from "./client";
import { agents, auditLog, chats } from "./schema";
import type { Reach } from "./scope";

type Agent = Reach & { name: string | null };
export type ChatView = "waiting" | "mine" | "all";
export type ChatRow = Chat & { preview: string; unread: boolean };

/** A condition for any chat query: everything, or only chats assigned to this person. */
export const visibleChats = (who: Reach): SQL | undefined => (who.scope === "all" ? undefined : eq(chats.assignee, who.email));


/** Null when there is no such chat or this person may not open it: the two look the same. */
export async function chatForAgent(db: Database, id: number, who: Reach): Promise<Chat | null> {
  const [chat] = await db.select().from(chats).where(and(eq(chats.id, id), visibleChats(who)));
  return chat ?? null;
}

export async function getChat(db: Database, id: number, who: Reach): Promise<(Chat & { messages: ChatMessage[] }) | null> {
  const chat = await chatForAgent(db, id, who);
  return chat ? { ...chat, messages: await listMessages(db, chat.id) } : null;
}

export async function listChats(db: Database, who: Reach, view: ChatView): Promise<ChatRow[]> {
  const where =
    view === "waiting" ? eq(chats.status, "waiting_team") : view === "mine" ? and(eq(chats.assignee, who.email), ne(chats.status, "closed")) : undefined;
  const preview = sql<string>`coalesce((select left(m.body, 80) from chat_messages m where m.chat_id = "chats"."id" and m.author_kind <> 'system' order by m.id desc limit 1), '')`;
  // Compared in the database, which keeps microseconds; a JavaScript date keeps only milliseconds.
  const unread = sql<boolean>`("chats"."last_customer_at" is not null and ("chats"."team_seen_at" is null or "chats"."last_customer_at" > "chats"."team_seen_at"))`;
  const rows = await db
    .select({ chat: chats, preview, unread })
    .from(chats)
    .where(and(where, visibleChats(who)))
    .orderBy(desc(chats.lastMessageAt))
    .limit(100);
  return rows.map(({ chat, preview, unread }) => ({ ...chat, preview, unread }));
}

export const countWaiting = (db: Database, who: Reach) => db.$count(chats, and(eq(chats.status, "waiting_team"), visibleChats(who)));

export async function markSeen(db: Database, who: Reach, id: number): Promise<void> {
  await db.update(chats).set({ teamSeenAt: sql`clock_timestamp()` }).where(and(eq(chats.id, id), visibleChats(who)));
}

/** Runs `change` on the chat while it is locked. Nothing happens for a chat that is out of reach or closed. */
async function withChat(db: Database, who: Reach, id: number, change: (tx: Parameters<Parameters<Database["transaction"]>[0]>[0], chat: Chat) => Promise<Chat | null>) {
  const saved = await db.transaction(async (tx) => {
    const [chat] = await tx.select().from(chats).where(and(eq(chats.id, id), visibleChats(who))).for("update");
    if (!chat || chat.status === "closed") return null;
    return change(tx, chat);
  });
  return saved;
}

const audit = (tx: Parameters<Parameters<Database["transaction"]>[0]>[0], actor: string, action: string, chat: Chat) =>
  tx.insert(auditLog).values({ actor, action: `chat: ${action}`, target: String(chat.id) });

async function reload(tx: Parameters<Parameters<Database["transaction"]>[0]>[0], chat: Chat) {
  const [fresh] = await tx.select().from(chats).where(eq(chats.id, chat.id));
  await notifyChat(tx, fresh, "state");
  return fresh;
}

/** The agent answers: the chat is theirs if nobody had it, and the AI stays out. */
export function agentSay(db: Database, agent: Agent, id: number, body: string) {
  return withChat(db, agent, id, async (tx, chat) => {
    await postMessage(tx, chat, { authorKind: "agent", authorName: agent.name ?? "Taskonomy team", body });
    await tx
      .update(chats)
      .set({ status: "team", assignee: chat.assignee ?? agent.email, teamSeenAt: sql`clock_timestamp()` })
      .where(eq(chats.id, chat.id));
    await audit(tx, agent.email, "reply", chat);
    return reload(tx, chat);
  });
}

export function setAi(db: Database, agent: Agent, id: number, on: boolean) {
  return withChat(db, agent, id, async (tx, chat) => {
    await tx.update(chats).set({ status: on ? "ai" : "team" }).where(eq(chats.id, chat.id));
    await postMessage(tx, chat, { authorKind: "system", authorName: "Taskonomy support", body: on ? "The AI assistant joined" : "The AI assistant left" });
    await audit(tx, agent.email, on ? "ai on" : "ai off", chat);
    return reload(tx, chat);
  });
}

export function closeChat(db: Database, agent: Agent, id: number) {
  return withChat(db, agent, id, async (tx, chat) => {
    await tx.update(chats).set({ status: "closed" }).where(eq(chats.id, chat.id));
    await audit(tx, agent.email, "close", chat);
    return reload(tx, chat);
  });
}

/** `assignee` null takes the chat off whoever had it. */
export function assignChat(db: Database, agent: Agent, id: number, assignee: string | null) {
  return withChat(db, agent, id, async (tx, chat) => {
    if (assignee) {
      const [member] = await tx.select({ email: agents.email }).from(agents).where(eq(agents.email, assignee));
      if (!member) return null;
    }
    await tx.update(chats).set({ assignee }).where(eq(chats.id, chat.id));
    await audit(tx, agent.email, "assign", chat);
    return reload(tx, chat);
  });
}
