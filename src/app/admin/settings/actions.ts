"use server";

import { refresh } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { removeMember, saveMember, type TeamResult } from "@/db/team";
import { requireAgent } from "@/lib/auth/session";
import type { FormState } from "@/lib/form";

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
  const parsed = z.object({ email, role: z.enum(["agent", "admin"]) }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return finish(await saveMember(getDb(), actor, parsed.data.email, parsed.data.role), state);
}

export async function dropMember(state: FormState, data: FormData): Promise<FormState> {
  const actor = await requireAdmin();
  const parsed = z.object({ email }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return finish(await removeMember(getDb(), actor, parsed.data.email), state);
}
