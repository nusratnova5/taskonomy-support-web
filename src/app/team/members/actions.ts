"use server";

import { refresh } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { deleteTag, mergeTags, renameTag } from "@/db/tags";
import { removeMember, saveMember, type TeamResult } from "@/db/team";
import { PAGE_KEYS } from "@/lib/team/pages";
import { requireAgent } from "@/lib/auth/session";
import { rowId, type FormState } from "@/lib/form";

const email = z.email("Enter a valid email address.").max(200);

async function requireAdmin() {
  const agent = await requireAgent();
  if (agent.role !== "admin") notFound();
  return agent.email;
}

function finish(result: TeamResult, state: FormState): FormState {
  if ("error" in result) return result;
  refresh();
  return { sent: (state.sent ?? 0) + 1 };
}

export async function addMember(state: FormState, data: FormData): Promise<FormState> {
  const actor = await requireAdmin();
  const parsed = z.object({ email, role: z.enum(["agent", "admin"]), scope: z.enum(["all", "assigned"]).default("all"), pages: z.array(z.enum(PAGE_KEYS)) }).safeParse({ ...Object.fromEntries(data), pages: data.getAll("pages") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return finish(await saveMember(getDb(), actor, parsed.data.email, parsed.data.role, parsed.data.scope, parsed.data.pages), state);
}

export async function dropMember(state: FormState, data: FormData): Promise<FormState> {
  const actor = await requireAdmin();
  const parsed = z.object({ email }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return finish(await removeMember(getDb(), actor, parsed.data.email), state);
}

export async function renameTicketTag(state: FormState, data: FormData): Promise<FormState> {
  const actor = await requireAdmin();
  const parsed = z.object({ id: rowId, name: z.string().max(100) }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const done = await renameTag(getDb(), actor, parsed.data.id, parsed.data.name);
  return finish(done ? { ok: true } : { error: "Use 1 to 30 characters that no other tag has." }, state);
}

export async function deleteTicketTag(state: FormState, data: FormData): Promise<FormState> {
  const actor = await requireAdmin();
  await deleteTag(getDb(), actor, rowId.parse(data.get("id")));
  return finish({ ok: true }, state);
}

export async function mergeTicketTag(state: FormState, data: FormData): Promise<FormState> {
  const actor = await requireAdmin();
  const parsed = z.object({ id: rowId, into: rowId }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: "Choose the tag to merge into." };
  const moved = await mergeTags(getDb(), actor, parsed.data.id, parsed.data.into);
  return finish(moved === null ? { error: "That tag no longer exists." } : { ok: true }, state);
}
