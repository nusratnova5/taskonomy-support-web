"use server";

import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import * as team from "@/db/agent-tickets";
import { getDb, type Database } from "@/db/client";
import { Refused } from "@/db/conversation";
import { makePrivate, removeReply } from "@/db/forum-changes";
import { topics } from "@/db/schema";
import { addTag, MAX_TAG, removeTag } from "@/db/tags";
import { closeStale } from "@/db/tickets";
import { requireAgent, requirePage } from "@/lib/auth/session";
import { fileIds, parentId, required, rowId, type FormState } from "@/lib/form";
import { tellCustomer, tellReply } from "@/lib/mail/notify";
import { PRIORITIES, STATUSES, type Priority, type Status } from "@/lib/tickets/rules";

// Every action checks the team member itself; a page check does not protect an action.

const GONE = "That ticket no longer exists.";
const next = (state: FormState) => {
  refresh();
  return { sent: (state.sent ?? 0) + 1 };
};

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
    return (await team.addNote(db, agent, id, body)) ? next(state) : { error: GONE };
  }
  await closeStale(db);
  let updated;
  try {
    updated = await team.agentReply(db, agent, id, body, attachments, agent.id, parent);
  } catch (error) {
    if (error instanceof Refused) return { error: error.message };
    throw error;
  }
  if (!updated) return { error: "This ticket is closed, so no reply can be sent." };
  tellReply(updated, "agent");
  return next(state);
}

/** Takes a customer's reply off the forum. The team still sees it, marked as removed. */
export async function removeCustomerReply(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const id = rowId.safeParse(data.get("messageId"));
  const done = id.success && (await removeReply(getDb(), { agent }, id.data));
  return done ? next(state) : { error: "This reply cannot be removed." };
}

export async function makeTicketPrivate(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const id = rowId.safeParse(data.get("id"));
  const done = id.success && (await makePrivate(getDb(), { agent }, id.data));
  return done ? next(state) : { error: "This ticket cannot be made private." };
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
  if (result.becameSolved) tellCustomer("solved", result.ticket);
  return next(state);
}

export async function bulkChange(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const parsed = z
    .object({
      ids: z.array(rowId).min(1, "Choose at least one ticket.").max(50, "Choose up to 50 tickets."),
      field: z.enum([...FIELDS, "addTag", "removeTag"]),
      value: z.string().max(200),
    })
    .safeParse({ ...Object.fromEntries(data), ids: data.getAll("id") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { ids, field, value } = parsed.data;
  const db = getDb();
  let count = 0;
  if (field === "addTag") {
    const tag = await addTag(db, agent, ids, value);
    if (!tag) return { error: `A tag is 1 to ${MAX_TAG} characters.` };
    count = tag.added;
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
      if (result.becameSolved) tellCustomer("solved", result.ticket);
    }
  }
  return { ...next(state), message: `Changed ${count} ${count === 1 ? "ticket" : "tickets"}.` };
}

export async function addSavedReply(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requirePage("replies");
  const parsed = z.object({ title: required(100, "title"), body: required(5000, "text") }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await team.saveReply(getDb(), agent.email, parsed.data.title, parsed.data.body);
  return next(state);
}

export async function removeSavedReply(data: FormData) {
  const agent = await requirePage("replies");
  await team.deleteReply(getDb(), agent.email, rowId.parse(data.get("id")));
  refresh();
}
