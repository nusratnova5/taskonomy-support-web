"use server";

import { updateTag } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import * as admin from "@/db/content-admin";
import { requirePage } from "@/lib/auth/session";
import { CONTENT_TAG } from "@/lib/content/cached";

export type FormState = { error: string } | null;

const id = z.coerce.number().int().positive().max(2_147_483_647);
const optionalId = z.preprocess((value) => value || undefined, id.optional());
const text = (max: number, name: string) => z.string().trim().min(1, `Fill in the ${name}.`).max(max, `The ${name} is too long.`);
const position = z.coerce.number().int().min(0).max(10_000).default(0);
const status = z.enum(["draft", "published"]);
const slug = z.string().max(100).default("");
const topicId = z.coerce.number({ error: "Choose a topic." }).int().positive("Choose a topic.");

const version = z.preprocess((value) => value || undefined, z.iso.datetime().optional());
/** An edit must say which copy it started from. */
const versioned = (value: { id?: number; version?: string }) => !value.id || Boolean(value.version);
const RELOAD = "Reload the page and try again.";

const guide = z.object({ id: optionalId, version, topicId, slug, title: text(200, "title"), body: text(50_000, "text"), status, position }).refine(versioned, RELOAD);
const faq = z.object({ id: optionalId, version, topicId, question: text(300, "question"), answer: text(5000, "answer"), status, position }).refine(versioned, RELOAD);
const topic = z.object({ id: optionalId, slug, title: text(100, "title"), position });

/** Every action checks the team member itself; a page check does not protect an action. */
async function save<T extends z.ZodType>(
  schema: T,
  data: FormData,
  write: (actor: string, input: z.output<T>) => Promise<admin.Result>,
  path: string,
): Promise<FormState> {
  const agent = await requirePage("content");
  const parsed = schema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await write(agent.email, parsed.data);
  if ("error" in result) return result;
  updateTag(CONTENT_TAG);
  redirect(`/team/content/${path}/${result.id}?saved=1`);
}

async function remove(data: FormData, erase: (actor: string, id: number) => Promise<admin.Result>, path: string) {
  const agent = await requirePage("content");
  const result = await erase(agent.email, id.parse(data.get("id")));
  if ("error" in result) redirect(`/team/content/${path}/${data.get("id")}?error=${encodeURIComponent(result.error)}`);
  updateTag(CONTENT_TAG);
  redirect("/team/content");
}

export async function submitGuide(_: FormState, data: FormData) {
  return save(guide, data, (actor, input) => admin.saveArticle(getDb(), actor, input), "guides");
}
export async function submitFaq(_: FormState, data: FormData) {
  return save(faq, data, (actor, input) => admin.saveFaq(getDb(), actor, input), "faqs");
}
/** The plan gives topics to admins. */
async function requireAdmin() {
  if ((await requirePage("content")).role !== "admin") notFound();
}

export async function submitTopic(_: FormState, data: FormData) {
  await requireAdmin();
  return save(topic, data, (actor, input) => admin.saveTopic(getDb(), actor, input), "topics");
}
export async function removeGuide(data: FormData) {
  await remove(data, (actor, key) => admin.deleteArticle(getDb(), actor, key), "guides");
}
export async function removeFaq(data: FormData) {
  await remove(data, (actor, key) => admin.deleteFaq(getDb(), actor, key), "faqs");
}
export async function removeTopic(data: FormData) {
  await requireAdmin();
  await remove(data, (actor, key) => admin.deleteTopic(getDb(), actor, key), "topics");
}
