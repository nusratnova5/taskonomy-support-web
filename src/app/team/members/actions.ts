"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { deleteTag, mergeTags, renameTag } from "@/db/tags";
import { removeMember, saveMember, type TeamResult } from "@/db/team";
import { PAGE_KEYS } from "@/lib/team/pages";
import { requireAdmin } from "@/lib/auth/session";
import { rowId, succeed, type FormState } from "@/lib/form";

const email = z.email("Enter a valid email address.").max(200);

function finish(result: TeamResult, state: FormState): FormState {
  return "error" in result ? result : succeed(state);
}

export async function addMember(state: FormState, data: FormData): Promise<FormState> {
  const { email: actor } = await requireAdmin();
  const parsed = z.object({ email, role: z.enum(["agent", "admin"]), scope: z.enum(["all", "assigned"]).default("all"), pages: z.array(z.enum(PAGE_KEYS)) }).safeParse({ ...Object.fromEntries(data), pages: data.getAll("pages") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return finish(await saveMember(getDb(), actor, parsed.data.email, parsed.data.role, parsed.data.scope, parsed.data.pages), state);
}

export async function dropMember(state: FormState, data: FormData): Promise<FormState> {
  const { email: actor } = await requireAdmin();
  const parsed = z.object({ email }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return finish(await removeMember(getDb(), actor, parsed.data.email), state);
}

export async function renameTicketTag(state: FormState, data: FormData): Promise<FormState> {
  const { email: actor } = await requireAdmin();
  const parsed = z.object({ id: rowId, name: z.string().max(100) }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const done = await renameTag(getDb(), actor, parsed.data.id, parsed.data.name);
  return done ? succeed(state) : { error: "Use 1 to 30 characters that no other tag has." };
}

export async function deleteTicketTag(state: FormState, data: FormData): Promise<FormState> {
  const { email: actor } = await requireAdmin();
  await deleteTag(getDb(), actor, rowId.parse(data.get("id")));
  return succeed(state);
}

export async function mergeTicketTag(_: FormState, data: FormData): Promise<FormState> {
  const { email: actor } = await requireAdmin();
  const parsed = z.object({ id: rowId, into: rowId }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: "Choose the tag to merge into." };
  const moved = await mergeTags(getDb(), actor, parsed.data.id, parsed.data.into);
  if (moved === null) return { error: "That tag no longer exists." };
  // This tag's form went with it, so the message is shown on the tag that was kept.
  redirect(`/team/members?tag=${parsed.data.into}&merged=1`);
}
