"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { FilesGone } from "@/db/conversation";
import { hit } from "@/db/rate-limit";
import { suggestGuides } from "@/db/search";
import * as mine from "@/db/tickets";
import { requireUser } from "@/lib/auth/session";
import { fileIds, HOUR, required, rowId, TOO_MANY, type FormState } from "@/lib/form";
import { tellCustomer, tellTeam } from "@/lib/mail/notify";
import { PRIORITIES } from "@/lib/tickets/rules";
import { myWorkspaces } from "@/lib/workspace";

const ticket = z.object({
  topicId: rowId.optional().catch(undefined),
  subject: required(150, "subject"),
  body: required(10_000, "description"),
  priority: z.enum(PRIORITIES),
  workspace: z.string().max(100).optional(),
  attachments: fileIds,
});

export async function submitTicket(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser("/tickets/new");
  const parsed = ticket.safeParse({ ...Object.fromEntries(data), attachments: data.getAll("file") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = getDb();
  if (!(await hit(db, `ticket:${user.id}`, 10, HOUR))) return { error: TOO_MANY };

  // Read again here: the browser only says which one, never what it contains.
  const workspaces = await myWorkspaces(user.id);
  const chosen = workspaces.find((w) => w.id === parsed.data.workspace) ?? workspaces[0];
  let created;
  try {
    created = await mine.createTicket(db, user, {
      ...parsed.data,
      topicId: parsed.data.topicId ?? null,
      workspace: chosen ? { name: chosen.name, plan: chosen.plan, role: chosen.role } : null,
    });
  } catch (error) {
    if (error instanceof FilesGone) return { error: error.message };
    throw error;
  }
  tellCustomer("received", created);
  tellTeam("new", created);
  redirect(`/tickets/${created.id}`);
}

export async function submitReply(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser("/tickets");
  const parsed = z
    .object({ id: rowId, body: required(10_000, "message"), attachments: fileIds })
    .safeParse({ ...Object.fromEntries(data), attachments: data.getAll("file") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = getDb();
  if (!(await hit(db, `reply:${user.id}`, 30, HOUR))) return { error: TOO_MANY };
  await mine.closeStale(db);
  let updated;
  try {
    updated = await mine.replyAsCustomer(db, user, parsed.data.id, parsed.data.body, parsed.data.attachments);
  } catch (error) {
    if (error instanceof FilesGone) return { error: error.message };
    throw error;
  }
  if (!updated) return { error: "This ticket is closed. Please open a new one." };
  tellTeam("reply", updated);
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
