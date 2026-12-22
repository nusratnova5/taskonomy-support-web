"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import * as team from "@/db/updates-admin";
import { requirePage } from "@/lib/auth/session";
import { CHANGELOG_TAG } from "@/lib/content/cached";
import { required, rowId, type FormState } from "@/lib/form";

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

async function actor() {
  return (await requirePage("changelog")).email;
}

export async function submitEntry(_: FormState, data: FormData): Promise<FormState> {
  const who = await actor();
  const parsed = entry.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await team.saveEntry(getDb(), who, parsed.data);
  if ("error" in result) return result;
  updateTag(CHANGELOG_TAG);
  redirect(`/team/changelog/${result.id}?saved=1`);
}

export async function removeEntry(data: FormData) {
  const who = await actor();
  await team.deleteEntry(getDb(), who, rowId.parse(data.get("id")));
  updateTag(CHANGELOG_TAG);
  redirect("/team/changelog");
}
