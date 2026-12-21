"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { confirmEmail } from "@/lib/auth/confirm";
import { getAuth } from "@/lib/auth/server";
import type { FormState } from "@/lib/form";

const input = z.object({ token: z.string().max(2000), password: z.string().min(1, "Enter your password.").max(128) });

export async function confirm(_: FormState, data: FormData): Promise<FormState> {
  const parsed = input.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await confirmEmail(getAuth(), getDb(), parsed.data.token, parsed.data.password);
  if (result === "bad-link") return { error: "This link is not valid or has expired. Sign in to get a new one." };
  if (result === "bad-password") return { error: "That password does not match. If you have forgotten it, reset it." };
  redirect("/login?confirmed=1");
}
