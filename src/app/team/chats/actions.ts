"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import * as chatsDb from "@/db/agent-chats";
import { ownerKey, ownerOf } from "@/db/chats";
import { getDb } from "@/db/client";
import { tickets } from "@/db/schema";
import { requireAgent } from "@/lib/auth/session";
import { chatBus } from "@/lib/chat/bus";
import { required, rowId, type FormState } from "@/lib/form";
import { tellCustomer } from "@/lib/mail/notify";

// Every action checks the team member itself; a page check does not protect an action.

const GONE = "This chat is closed or no longer exists.";

export async function sendChatReply(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const parsed = z.object({ id: rowId, body: required(5000, "message") }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = getDb();
  const chat = await chatsDb.agentSay(db, agent, parsed.data.id, parsed.data.body);
  if (!chat) return { error: GONE };
  // A customer who has left the page gets an email with the link to their request.
  if (chat.ticketId && !chatBus().isOnline(ownerKey(ownerOf(chat)))) {
    const [ticket] = await db.select().from(tickets).where(eq(tickets.id, chat.ticketId));
    if (ticket) tellCustomer("replied", ticket);
  }
  return { sent: (state.sent ?? 0) + 1 };
}

const chatId = z.object({ id: rowId });

export async function setChatAi(data: FormData) {
  const agent = await requireAgent();
  const parsed = chatId.extend({ on: z.enum(["0", "1"]) }).parse(Object.fromEntries(data));
  await chatsDb.setAi(getDb(), agent, parsed.id, parsed.on === "1");
  refresh();
}

export async function assignChatToMe(data: FormData) {
  const agent = await requireAgent();
  await chatsDb.assignChat(getDb(), agent, chatId.parse(Object.fromEntries(data)).id, agent.email);
  refresh();
}

export async function closeChatAction(data: FormData) {
  const agent = await requireAgent();
  await chatsDb.closeChat(getDb(), agent, chatId.parse(Object.fromEntries(data)).id);
  refresh();
}

/** Called while the team has the chat open, so its unread mark goes away. */
export async function markChatSeen(id: number) {
  const agent = await requireAgent();
  await chatsDb.markSeen(getDb(), agent, rowId.parse(id));
  refresh();
}
