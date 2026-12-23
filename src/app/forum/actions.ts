"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAgentRole } from "@/db/agents";
import { getDb } from "@/db/client";
import { Refused } from "@/db/conversation";
import * as forum from "@/db/forum-changes";
import { hit } from "@/db/rate-limit";
import { closeStale, isMyTicket, replyAsCustomer } from "@/db/tickets";
import { requireUser } from "@/lib/auth/session";
import { fileIds, HOUR, parentId, required, rowId, TOO_MANY, type FormState } from "@/lib/form";
import { ticketHref } from "@/lib/forum/query";
import { tellReply } from "@/lib/mail/notify";

// Every action checks the person itself; a page check does not protect an action.

const next = (state: FormState): FormState => {
  refresh();
  return { sent: (state.sent ?? 0) + 1 };
};

/** The server works out who is writing. The form never says. */
export async function postReply(state: FormState, data: FormData): Promise<FormState> {
  const shown = rowId.safeParse(data.get("id"));
  const user = await requireUser(shown.success ? `/forum/${shown.data}` : "/forum");
  const parsed = z
    .object({ id: rowId, body: required(10_000, "message"), attachments: fileIds, parentId })
    .safeParse({ ...Object.fromEntries(data), attachments: data.getAll("file") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, body, attachments, parentId: parent } = parsed.data;
  const db = getDb();
  const mine = await isMyTicket(db, user.id, id);
  if (!mine) {
    if (await getAgentRole(db, user.email)) return { error: "Answer from the team inbox." };
    if (attachments.length) return { error: "Only the person who asked can attach files." };
  }
  if (!(await hit(db, mine ? `reply:${user.id}` : `forum-reply:${user.id}`, mine ? 30 : 20, HOUR))) return { error: TOO_MANY };
  await closeStale(db);
  let saved;
  try {
    saved = mine ? await replyAsCustomer(db, user, id, body, attachments, parent) : await forum.replyAsMember(db, user, id, body, parent);
  } catch (error) {
    if (error instanceof Refused) return { error: error.message };
    throw error;
  }
  if (!saved) return { error: "This ticket is no longer open for replies." };
  tellReply(saved, mine ? "customer" : "member");
  // It turned private while they were writing: this page is gone, and their reply is on the other one.
  if (saved.visibility === "private") redirect(ticketHref(saved, saved.messageId));
  return next(state);
}

/** Called by the heart, which shows the result itself. */
export async function like(messageId: number, on: boolean): Promise<{ likes: number; liked: boolean } | { error: string }> {
  const user = await requireUser("/forum");
  const parsed = z.object({ messageId: rowId, on: z.boolean() }).safeParse({ messageId, on });
  if (!parsed.success) return { error: "This reply cannot be liked." };
  const db = getDb();
  if (!(await hit(db, `forum-like:${user.id}`, 100, HOUR))) return { error: TOO_MANY };
  return (await forum.setLike(db, user.id, parsed.data.messageId, parsed.data.on)) ?? { error: "This reply cannot be liked." };
}

export async function removeMyReply(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser("/forum");
  const id = rowId.safeParse(data.get("messageId"));
  const done = id.success && (await forum.removeReply(getDb(), { userId: user.id, email: user.email }, id.data));
  return done ? next(state) : { error: "This reply cannot be removed." };
}

export async function makeMyTicketPrivate(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser("/forum");
  const id = rowId.safeParse(data.get("id"));
  const done = id.success && (await forum.makePrivate(getDb(), { userId: user.id, email: user.email }, id.data));
  if (!done) return { error: "This ticket cannot be made private." };
  redirect(`/tickets/${id.data}`);
}

export async function markSolved(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser("/forum");
  const id = rowId.safeParse(data.get("id"));
  const done = id.success && (await forum.solveMyTicket(getDb(), user.id, id.data));
  return done ? next(state) : { error: "This ticket cannot be marked as solved." };
}
