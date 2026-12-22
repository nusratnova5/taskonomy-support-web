"use server";

import { refresh } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";
import { setBlocked } from "@/db/customers";
import { getDb } from "@/db/client";
import { requirePage } from "@/lib/auth/session";
import type { FormState } from "@/lib/form";

async function change(state: FormState, data: FormData, blocked: boolean): Promise<FormState> {
  const actor = await requirePage("customers");
  // Looking customers up is for the whole team; blocking is for admins.
  if (actor.role !== "admin") notFound();
  const parsed = z.object({ id: z.uuid() }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: "That customer no longer exists." };
  const result = await setBlocked(getDb(), actor.email, parsed.data.id, blocked);
  if ("error" in result) return result;
  refresh();
  return { sent: (state.sent ?? 0) + 1 };
}

export async function blockCustomer(state: FormState, data: FormData) {
  return change(state, data, true);
}

export async function unblockCustomer(state: FormState, data: FormData) {
  return change(state, data, false);
}
