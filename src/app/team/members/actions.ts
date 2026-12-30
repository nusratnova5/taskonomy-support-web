"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { deleteTag, mergeTags, renameTag } from "@/db/tags";
import { hasAccount, listTeam, removeMember, saveMember, type TeamResult } from "@/db/team";
import { teamMail } from "@/lib/mail/account";
import { canEmail, deliver } from "@/lib/mail/send";
import { siteUrl } from "@/lib/site";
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
  const saved = await saveMember(getDb(), actor, parsed.data.email, parsed.data.role, parsed.data.scope, parsed.data.pages);
  if ("error" in saved || !saved.created) return finish(saved, state);
  // Someone new: tell them, so the admin does not have to. Waited for, so the admin can see whether it went out.
  const to = parsed.data.email.trim().toLowerCase();
  const sent = canEmail() && (await deliver(teamMail(to, parsed.data.role, siteUrl(), Boolean(saved.joined))));
  const how = saved.joined ? "They already have an account, so it works now." : "They have no account yet: access starts when they sign up with this address, so check it is right.";
  return { ...succeed(state), message: `Added. ${sent ? `We emailed ${to}. ` : `We could not email ${to}, so tell them yourself. `}${how}` };
}

/** For someone added but not signed up yet: sends the invitation again. */
export async function resendInvite(state: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z.object({ email }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = getDb();
  const [member] = (await listTeam(db)).filter((m) => m.email === parsed.data.email.trim().toLowerCase());
  if (!member) return { error: "That address is not on the team." };
  if (member.joined || (await hasAccount(db, member.email))) return { error: "They have signed up already." };
  if (!canEmail() || !(await deliver(teamMail(member.email, member.role, siteUrl(), false)))) return { error: "The email could not be sent. Tell them to sign up with this address." };
  return { ...succeed(state), message: `Invitation sent to ${member.email}.` };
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
