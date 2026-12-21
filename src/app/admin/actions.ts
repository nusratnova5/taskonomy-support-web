"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import * as team from "@/db/agent-tickets";
import { getDb } from "@/db/client";
import { FilesGone } from "@/db/conversation";
import { closeStale } from "@/db/tickets";
import { requireAgent } from "@/lib/auth/session";
import { fileIds, required, rowId, type FormState } from "@/lib/form";
import { tellCustomer } from "@/lib/mail/notify";
import { PRIORITIES, STATUSES } from "@/lib/tickets/rules";

// Every action checks the team member itself; a page check does not protect an action.

const GONE = "That ticket no longer exists.";
const next = (state: FormState) => {
  refresh();
  return { sent: (state.sent ?? 0) + 1 };
};

export async function sendAgentReply(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const parsed = z
    .object({ id: rowId, body: required(10_000, "message"), attachments: fileIds, internal: z.literal("on").optional() })
    .safeParse({ ...Object.fromEntries(data), attachments: data.getAll("file") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, body, attachments, internal } = parsed.data;
  const db = getDb();
  if (internal) {
    if (attachments.length) return { error: "Notes cannot have files. Remove them or untick the note." };
    return (await team.addNote(db, agent, id, body)) ? next(state) : { error: GONE };
  }
  await closeStale(db);
  let updated;
  try {
    updated = await team.agentReply(db, agent, id, body, attachments, agent.id);
  } catch (error) {
    if (error instanceof FilesGone) return { error: error.message };
    throw error;
  }
  if (!updated) return { error: "This ticket is closed, so no reply can be sent." };
  tellCustomer("replied", updated);
  return next(state);
}

export async function changeTicket(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const parsed = z
    .object({
      id: rowId,
      status: z.enum(STATUSES),
      priority: z.enum(PRIORITIES),
      assignee: z.string().max(200),
      seenStatus: z.enum(STATUSES),
      seenPriority: z.enum(PRIORITIES),
      seenAssignee: z.string().max(200),
    })
    .safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, assignee, status, priority } = parsed.data;
  const seen = { status: parsed.data.seenStatus, priority: parsed.data.seenPriority, assignee: parsed.data.seenAssignee || null };
  const db = getDb();
  if (assignee && !(await team.listAgents(db)).some((a) => a.email === assignee)) return { error: "That person is not on the team." };
  const result = await team.updateTicket(db, agent.email, id, { status, priority, assignee: assignee || null }, seen);
  if (!result) return { error: GONE };
  if ("stale" in result) {
    refresh();
    return { error: "This ticket changed while you were looking at it. Check it and update again." };
  }
  if (result.becameSolved) tellCustomer("solved", result.ticket);
  return next(state);
}

export async function addSavedReply(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAgent();
  const parsed = z.object({ title: required(100, "title"), body: required(5000, "text") }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await team.saveReply(getDb(), agent.email, parsed.data.title, parsed.data.body);
  return next(state);
}

export async function removeSavedReply(data: FormData) {
  const agent = await requireAgent();
  await team.deleteReply(getDb(), agent.email, rowId.parse(data.get("id")));
  refresh();
}
