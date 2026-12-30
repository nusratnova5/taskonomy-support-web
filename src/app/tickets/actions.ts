"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { orRefusal } from "@/db/conversation";
import { overLimit } from "@/db/limits";
import { suggestGuides } from "@/db/search";
import { makePrivate, makePublic } from "@/db/forum-changes";
import * as mine from "@/db/tickets";
import { requireUser } from "@/lib/auth/session";
import { fileIds, parentId, required, rowId, succeed, type FormState } from "@/lib/form";
import { ticketHref } from "@/lib/forum/query";
import { tellCustomer, tellReply, tellTeam } from "@/lib/mail/notify";
import { withoutNul } from "@/lib/text";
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
  const over = await overLimit(db, parsed.data.visibility === "public" ? ["tickets", "publicTickets"] : "tickets", user.id);
  if (over) return { error: over };

  // Customers do not rank their own request; the team sets the priority.
  const result = await orRefusal(mine.createTicket(db, user, { ...parsed.data, priority: "normal", topicId: parsed.data.topicId ?? null }));
  if ("error" in result) return result;
  tellCustomer("received", result.saved);
  tellTeam("new", result.saved);
  redirect(`${ticketHref(result.saved)}?sent=1`);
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
  const result = await orRefusal(mine.replyAsCustomer(db, user, parsed.data.id, parsed.data.body, parsed.data.attachments, parsed.data.parentId));
  if ("error" in result) return result;
  if (!result.saved) return { error: "This ticket is closed. Please send a new question." };
  tellReply(result.saved, "customer");
  return succeed(state);
}

export async function rateTicket(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser("/tickets");
  const parsed = z
    .object({ id: rowId, rating: z.coerce.number({ error: "Choose a rating." }).int().min(1, "Choose a rating.").max(5), comment: z.string().overwrite(withoutNul).trim().max(1000).default("") })
    .safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const saved = await mine.rateMyTicket(getDb(), user.id, parsed.data.id, parsed.data.rating, parsed.data.comment);
  if (!saved) return { error: "This ticket cannot be rated." };
  return succeed(state);
}

/** The asker moves their own ticket on or off the community page. */
export async function setMyTicketVisibility(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser("/tickets");
  const parsed = z.object({ id: rowId, to: z.enum(VISIBILITIES), stay: z.string().optional() }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: "This ticket cannot be changed." };
  const { id, to, stay } = parsed.data;
  const db = getDb();
  if (to === "public") {
    const over = await overLimit(db, "publicTickets", user.id);
    if (over) return { error: over };
  }
  const done = to === "public" ? await makePublic(db, user.id, user.email, id) : await makePrivate(db, { userId: user.id, email: user.email }, id);
  if (!done) return { error: to === "public" ? "This ticket cannot be made public." : "This ticket cannot be made private." };
  // From the list the person stays there and the row updates; from a ticket the page itself has moved.
  if (stay) return succeed(state);
  redirect(ticketHref({ id, visibility: to }));
}

export async function suggest(subject: string) {
  await requireUser("/tickets/new");
  return suggestGuides(getDb(), String(subject));
}
