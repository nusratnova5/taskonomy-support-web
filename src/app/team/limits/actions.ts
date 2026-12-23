"use server";

import { getDb } from "@/db/client";
import { saveLimits } from "@/db/limits";
import { requireAdmin } from "@/lib/auth/session";
import { succeed, type FormState } from "@/lib/form";
import { LIMIT_KEYS, LIMITS, MAX_LIMIT, type LimitKey } from "@/lib/limits";

export async function changeLimits(state: FormState, data: FormData): Promise<FormState> {
  const agent = await requireAdmin();
  const changes: Partial<Record<LimitKey, { on: boolean; amount?: number }>> = {};
  for (const key of LIMIT_KEYS) {
    if (data.get(`${key}-on`) !== "on") {
      changes[key] = { on: false };
      continue;
    }
    const typed = String(data.get(key) ?? "").trim();
    const amount = /^\d{1,4}$/.test(typed) ? Number(typed) : 0;
    if (amount < 1 || amount > MAX_LIMIT) return { error: `${LIMITS[key].label}: enter a whole number from 1 to 1,000.` };
    changes[key] = { on: true, amount };
  }
  await saveLimits(getDb(), agent.email, changes);
  return succeed(state);
}
