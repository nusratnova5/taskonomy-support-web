"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import * as team from "@/db/agent-tickets";
import { getDb, type Database } from "@/db/client";
import { orRefusal } from "@/db/conversation";
import { makePrivate, removeReply } from "@/db/forum-changes";
import { topics } from "@/db/schema";
import type { Reach } from "@/db/scope";
import { addTag, cleanTag, MAX_TAG, removeTag } from "@/db/tags";
import { closeStale } from "@/db/tickets";
import { markRead } from "@/db/unread";
import { requireAdmin, requireAgent, requirePage } from "@/lib/auth/session";
import { fileIds, parentId, required, rowId, succeed, type FormState } from "@/lib/form";
import { tellAssignee, tellCustomer, tellPreviousAssignee, tellReply } from "@/lib/mail/notify";
import { PRIORITIES, STATUSES, type Priority, type Status } from "@/lib/tickets/rules";

// Every action checks the team member itself; a page check does not protect an action.

const GONE = "That ticket no longer exists.";

export async function sendAgentReply(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const parsed = z
    .object({ id: rowId, body: required(10_000, "message"), attachments: fileIds, internal: z.literal("on").optional(), parentId })
    .safeParse({ ...Object.fromEntries(data), attachments: data.getAll("file") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, body, attachments, internal, parentId: parent } = parsed.data;
  const db = getDb();
  if (internal) {
    if (attachments.length) return { error: "Notes cannot have files. Remove them or untick the note." };
    return (await team.addNote(db, agent, id, body)) ? succeed(state) : { error: GONE };
  }
  await closeStale(db);
  const result = await orRefusal(team.agentReply(db, agent, id, body, attachments, agent.id, parent));
  if ("error" in result) return result;
  if (!result.saved) return { error: "This ticket is closed, so no reply can be sent." };
  tellReply(result.saved, "agent");
  return succeed(state);
}

/** Called by the open ticket once it is on screen. `upTo` is the newest message shown there. */
export async function markTicketRead(ticketId: number, upTo: number): Promise<void> {
  const agent = await requireAgent();
  const parsed = z.object({ id: rowId, upTo: rowId }).safeParse({ id: ticketId, upTo });
  if (parsed.success && (await markRead(getDb(), agent, parsed.data.id, parsed.data.upTo))) refresh();
}

/** Takes a customer's reply off the forum. The team still sees it, marked as removed. */
export async function removeCustomerReply(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const id = rowId.safeParse(data.get("messageId"));
  const done = id.success && (await removeReply(getDb(), { agent }, id.data));
  return done ? succeed(state) : { error: "This reply cannot be removed." };
}

export async function makeTicketPrivate(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const id = rowId.safeParse(data.get("id"));
  const done = id.success && (await makePrivate(getDb(), { agent }, id.data));
  return done ? succeed(state) : { error: "This ticket cannot be made private." };
}

/** Admins only: it removes the ticket for good. */
export async function deleteTicket(state: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = rowId.safeParse(data.get("id"));
  if (!id.success || !(await team.deleteTicket(getDb(), admin.email, id.data))) return { error: GONE };
  refresh();
  redirect("/team/inbox", "replace");
}

const FIELDS = ["status", "priority", "assignee", "topicId"] as const;
type Field = (typeof FIELDS)[number];

/** The form's text as the value to store, or an error to show. */
async function fieldValue(db: Database, field: Field, text: string) {
  if (field === "status") return STATUSES.includes(text as Status) ? { value: text as Status } : { error: "Choose a status." };
  if (field === "priority") return PRIORITIES.includes(text as Priority) ? { value: text as Priority } : { error: "Choose a priority." };
  if (!text) return { value: null };
  if (field === "assignee") {
    return (await team.listAgents(db)).some((a) => a.email === text) ? { value: text } : { error: "That person is not on the team." };
  }
  const id = rowId.safeParse(text);
  if (!id.success) return { error: "Choose a topic." };
  const [topic] = await db.select({ id: topics.id }).from(topics).where(eq(topics.id, id.data));
  return topic ? { value: topic.id } : { error: "Choose a topic." };
}

/** After an agent limited to their own tickets gives away the one they have open: they can no longer open it, so back to the list. */
function leaveIfGivenAway(agent: Reach, field: string, value: string) {
  if (agent.scope !== "assigned" || field !== "assignee" || value === agent.email) return;
  refresh();
  redirect("/team/inbox", "replace");
}

/** Tells each person a change concerns, never the one who made it. */
function announce(result: Exclude<Awaited<ReturnType<typeof team.updateTicket>>, null | { stale: true }>, by: string) {
  if (result.becameSolved) tellCustomer("solved", result.ticket);
  if (result.reopened) tellCustomer("reopened", result.ticket);
  if (result.becameClosed) tellCustomer("closed", result.ticket);
  if (result.assigneeChanged) {
    tellAssignee(result.ticket, by);
    tellPreviousAssignee(result.ticket, result.previousAssignee, by);
  }
}

export async function changeTicket(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const parsed = z
    .object({ id: rowId, field: z.enum(FIELDS), value: z.string().max(200), seen: z.string().max(200) })
    .safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, field, value, seen } = parsed.data;
  const db = getDb();
  const wanted = await fieldValue(db, field, value);
  if ("error" in wanted) return { error: wanted.error };
  const shown = !seen ? null : field === "topicId" ? Number(seen) : seen;
  const result = await team.updateTicket(db, agent, id, { [field]: wanted.value }, { [field]: shown });
  if (!result) return { error: GONE };
  if ("stale" in result) {
    refresh();
    return { error: "This ticket changed while you were looking at it. Check it and change it again." };
  }
  announce(result, agent.email);
  leaveIfGivenAway(agent, field, value);
  return succeed(state);
}

export async function bulkChange(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const parsed = z
    .object({
      ids: z.array(rowId).min(1, "Choose at least one ticket.").max(50, "Choose up to 50 tickets."),
      field: z.enum([...FIELDS, "addTag", "removeTag"]),
      value: z.string().max(200),
      // The ticket on screen beside the list, if there is one.
      open: rowId.optional(),
    })
    .safeParse({ ...Object.fromEntries(data), ids: data.getAll("id") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { ids, field, value, open } = parsed.data;
  const db = getDb();
  let count = 0;
  if (field === "addTag") {
    if (!cleanTag(value)) return { error: `A tag is 1 to ${MAX_TAG} characters.` };
    count = (await addTag(db, agent, ids, value))?.added ?? 0;
  } else if (field === "removeTag") {
    const tag = rowId.safeParse(value);
    if (!tag.success) return { error: "Choose a tag." };
    count = await removeTag(db, agent, ids, tag.data);
  } else {
    const wanted = await fieldValue(db, field, value);
    if ("error" in wanted) return { error: wanted.error };
    for (const id of ids) {
      const result = await team.updateTicket(db, agent, id, { [field]: wanted.value });
      if (!result || "stale" in result) continue;
      if (result.changed) count++;
      announce(result, agent.email);
    }
  }
  if (open && ids.includes(open)) leaveIfGivenAway(agent, field, value);
  return { ...succeed(state), message: `Changed ${count} ${count === 1 ? "ticket" : "tickets"}.` };
}

export async function addSavedReply(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requirePage("replies");
  const parsed = z.object({ title: required(100, "title"), body: required(5000, "text") }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await team.saveReply(getDb(), agent.email, parsed.data.title, parsed.data.body);
  return succeed(state);
}

export async function removeSavedReply(data: FormData) {
  const agent = await requirePage("replies");
  await team.deleteReply(getDb(), agent.email, rowId.parse(data.get("id")));
  refresh();
}
