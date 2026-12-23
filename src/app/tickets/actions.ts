"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { FilesGone, Refused } from "@/db/conversation";
import { overLimit } from "@/db/limits";
import { suggestGuides } from "@/db/search";
import * as mine from "@/db/tickets";
import { requireUser } from "@/lib/auth/session";
import { fileIds, parentId, required, rowId, type FormState } from "@/lib/form";
import { ticketHref } from "@/lib/forum/query";
import { tellCustomer, tellReply, tellTeam } from "@/lib/mail/notify";
import { VISIBILITIES } from "@/lib/tickets/rules";

const ticket = z.object({
  topicId: rowId.optional().catch(undefined),
  subject: required(150, "subject"),
  body: required(10_000, "description"),
  attachments: fileIds,
  // Anything but a clear choice of public is private.
  visibility: z.enum(VISIBILITIES).catch("private"),
});

export async function submitTicket(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser("/tickets/new");
  const parsed = ticket.safeParse({ ...Object.fromEntries(data), attachments: data.getAll("file") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = getDb();
  const over = (await overLimit(db, "tickets", user.id)) ?? (parsed.data.visibility === "public" ? await overLimit(db, "publicTickets", user.id) : null);
  if (over) return { error: over };

  let created;
  try {
    created = await mine.createTicket(db, user, {
      ...parsed.data,
      // Customers do not rank their own request; the team sets it.
      priority: "normal",
      topicId: parsed.data.topicId ?? null,
    });
  } catch (error) {
    if (error instanceof FilesGone) return { error: error.message };
    throw error;
  }
  tellCustomer("received", created);
  tellTeam("new", created);
  redirect(ticketHref(created));
}

export async function submitReply(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser("/tickets");
  const parsed = z
    .object({ id: rowId, body: required(10_000, "message"), attachments: fileIds, parentId })
    .safeParse({ ...Object.fromEntries(data), attachments: data.getAll("file") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = getDb();
  const over = await overLimit(db, "ownReplies", user.id);
  if (over) return { error: over };
  await mine.closeStale(db);
  let updated;
  try {
    updated = await mine.replyAsCustomer(db, user, parsed.data.id, parsed.data.body, parsed.data.attachments, parsed.data.parentId);
  } catch (error) {
    if (error instanceof Refused) return { error: error.message };
    throw error;
  }
  if (!updated) return { error: "This ticket is closed. Please open a new one." };
  tellReply(updated, "customer");
  refresh();
  return { sent: (state.sent ?? 0) + 1 };
}

export async function closeTicket(data: FormData) {
  const user = await requireUser("/tickets");
  const id = rowId.parse(data.get("id"));
  await mine.closeMyTicket(getDb(), user.id, id);
  refresh();
}

export async function rateTicket(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser("/tickets");
  const parsed = z
    .object({ id: rowId, rating: z.coerce.number({ error: "Choose a rating." }).int().min(1, "Choose a rating.").max(5), comment: z.string().trim().max(1000).default("") })
    .safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const saved = await mine.rateMyTicket(getDb(), user.id, parsed.data.id, parsed.data.rating, parsed.data.comment);
  if (!saved) return { error: "This ticket cannot be rated." };
  refresh();
  return { sent: (state.sent ?? 0) + 1 };
}

export async function suggest(subject: string) {
  await requireUser("/tickets/new");
  return suggestGuides(getDb(), String(subject));
}
