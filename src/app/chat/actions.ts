"use server";

import { after } from "next/server";
import { getDb } from "@/db/client";
import { findActiveChat, postMessage, startChat, type Chat, type Owner } from "@/db/chats";
import { normalizeEmail } from "@/db/email";
import { getSessionUser } from "@/lib/auth/session";
import { geminiFromEnv } from "@/lib/chat/gemini";
import { respond } from "@/lib/chat/respond";
import { ensureVisitorHash } from "@/lib/chat/visitor";
import { required, type FormState } from "@/lib/form";

const body = required(2000, "message");

/** The signed-in customer, or the visitor with their cookie (given one the first time). */
async function whoIsWriting(): Promise<{ owner: Owner; name: string | null; email: string | null }> {
  const user = await getSessionUser();
  if (user) return { owner: { userId: user.id }, name: user.name, email: normalizeEmail(user.email) };
  return { owner: { visitorHash: await ensureVisitorHash() }, name: null, email: null };
}

export async function sendChatMessage(state: FormState, data: FormData): Promise<FormState> {
  const parsed = body.safeParse(data.get("body"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { owner, name, email } = await whoIsWriting();
  const db = getDb();
  const chat: Chat = (await findActiveChat(db, owner)) ?? (await startChat(db, owner, { name, email }));
  // A visitor who gave their name at handoff keeps it on later messages.
  await postMessage(db, chat, { authorKind: "customer", authorName: name ?? chat.name ?? "Visitor", body: parsed.data });
  // After the response, so the customer does not wait for the AI; the reply arrives over the stream.
  after(async () => {
    try {
      await respond(db, chat.id, geminiFromEnv(process.env));
    } catch (error) {
      console.error("Could not answer the chat", error);
    }
  });
  return { sent: (state.sent ?? 0) + 1 };
}
