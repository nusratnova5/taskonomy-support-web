"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import type { Result } from "@/db/content-admin";
import * as team from "@/db/updates-admin";
import { requireAgent } from "@/lib/auth/session";
import { CHANGELOG_TAG, STATUS_TAG } from "@/lib/content/cached";
import { required, rowId, type FormState } from "@/lib/form";
import { COMPONENT_STATES, INCIDENT_STATES } from "@/lib/status/states";

// Every action checks the team member itself; a page check does not protect an action.

const entry = z
  .object({
    id: z.preprocess((value) => value || undefined, rowId.optional()),
    version: z.preprocess((value) => value || undefined, z.iso.datetime().optional()),
    releasedOn: z.iso.date("Choose a date."),
    title: required(200, "title"),
    body: required(20_000, "text"),
    status: z.enum(["draft", "published"]),
  })
  .refine((value) => !value.id || value.version, "Reload the page and try again.");

const update = { state: z.enum(INCIDENT_STATES), body: required(5000, "message") };

async function actor() {
  return (await requireAgent()).email;
}

/** Publishes the change at once and reports it to the form. */
function finish(result: Result, state: FormState): FormState {
  if ("error" in result) return { error: result.error };
  updateTag(STATUS_TAG);
  return { sent: (state.sent ?? 0) + 1 };
}

export async function submitEntry(_: FormState, data: FormData): Promise<FormState> {
  const who = await actor();
  const parsed = entry.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await team.saveEntry(getDb(), who, parsed.data);
  if ("error" in result) return result;
  updateTag(CHANGELOG_TAG);
  redirect(`/admin/changelog/${result.id}?saved=1`);
}

export async function removeEntry(data: FormData) {
  const who = await actor();
  await team.deleteEntry(getDb(), who, rowId.parse(data.get("id")));
  updateTag(CHANGELOG_TAG);
  redirect("/admin/changelog");
}

export async function changeComponent(state: FormState, data: FormData): Promise<FormState> {
  const who = await actor();
  const parsed = z
    .object({ id: rowId, state: z.enum(COMPONENT_STATES), seen: z.enum(COMPONENT_STATES) })
    .safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await team.setComponentState(getDb(), who, parsed.data.id, parsed.data.state, parsed.data.seen);
  // Also after a refusal, so the page shows what the colleague set.
  updateTag(STATUS_TAG);
  return finish(result, state);
}

export async function addComponent(state: FormState, data: FormData): Promise<FormState> {
  const who = await actor();
  const parsed = z.object({ name: required(100, "name") }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return finish(await team.addComponent(getDb(), who, parsed.data.name), state);
}

export async function removeComponent(data: FormData) {
  const who = await actor();
  await team.deleteComponent(getDb(), who, rowId.parse(data.get("id")));
  updateTag(STATUS_TAG);
}

export async function openIncident(state: FormState, data: FormData): Promise<FormState> {
  const who = await actor();
  const parsed = z.object({ title: required(200, "title"), ...update }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return finish(await team.openIncident(getDb(), who, parsed.data), state);
}

export async function postUpdate(state: FormState, data: FormData): Promise<FormState> {
  const who = await actor();
  const parsed = z.object({ id: rowId, seen: rowId, ...update }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, state: stage, body, seen } = parsed.data;
  const result = await team.addIncidentUpdate(getDb(), who, id, stage, body, seen);
  updateTag(STATUS_TAG);
  return finish(result, state);
}

export async function removeIncident(data: FormData) {
  const who = await actor();
  await team.deleteIncident(getDb(), who, rowId.parse(data.get("id")));
  updateTag(STATUS_TAG);
}
