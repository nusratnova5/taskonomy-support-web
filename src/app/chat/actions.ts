"use server";

import { after } from "next/server";
import { z } from "zod";
import { attachContact } from "@/db/chat-handoff";
import { getDb } from "@/db/client";
import { findActiveChat, postMessage, startChat, type Chat, type Owner } from "@/db/chats";
import { normalizeEmail } from "@/db/email";
import { getSessionUser } from "@/lib/auth/session";
import { geminiFromEnv } from "@/lib/chat/gemini";
import { respond } from "@/lib/chat/respond";
import { ensureVisitorHash, readVisitorHash } from "@/lib/chat/visitor";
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

const contact = z.object({ name: required(100, "name"), email: z.email("Enter a valid email address.").max(200) });

/** A visitor says who they are after the handoff, so the team can reach them if they leave. */
export async function submitChatContact(state: FormState, data: FormData): Promise<FormState> {
  // Checked in this order, so an empty name is named before an address problem.
  const parsed = contact.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const user = await getSessionUser();
  const visitorHash = user ? null : await readVisitorHash();
  const owner: Owner | null = user ? { userId: user.id } : visitorHash ? { visitorHash } : null;
  const saved = owner && (await attachContact(getDb(), owner, parsed.data));
  if (!saved) return { error: "Send a message first." };
  return { sent: (state.sent ?? 0) + 1 };
}
