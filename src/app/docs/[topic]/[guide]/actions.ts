"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { getDb } from "@/db/client";
import { hit } from "@/db/rate-limit";
import { explainRating, rateArticle } from "@/db/ratings";
import { HOUR } from "@/lib/dates";
import { withoutNul } from "@/lib/text";
import { visitorAddress } from "@/lib/visitor";

const input = z.object({ articleId: z.number().int().positive().max(2_147_483_647), helpful: z.boolean() });

/** Open to anyone. One vote per browser per guide. */
export async function rate(articleId: number, helpful: boolean): Promise<boolean> {
  const parsed = input.safeParse({ articleId, helpful });
  if (!parsed.success) return false;
  if (!(await hit(getDb(), `vote:${await visitorAddress()}`, 30, HOUR))) return false;
  const store = await cookies();
  const saved = z.uuid().safeParse(store.get("visitor")?.value);
  const visitor = saved.success ? saved.data : crypto.randomUUID();
  store.set("visitor", visitor, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return rateArticle(getDb(), parsed.data.articleId, visitor, parsed.data.helpful);
}

const missing = z.object({ articleId: input.shape.articleId, comment: z.string().overwrite(withoutNul).trim().min(1).max(1000) });

/** What was missing, from someone who has just said "No". */
export async function explain(articleId: number, comment: string): Promise<boolean> {
  const parsed = missing.safeParse({ articleId, comment });
  const visitor = z.uuid().safeParse((await cookies()).get("visitor")?.value);
  if (!parsed.success || !visitor.success) return false;
  if (!(await hit(getDb(), `vote:${await visitorAddress()}`, 30, HOUR))) return false;
  return explainRating(getDb(), parsed.data.articleId, visitor.data, parsed.data.comment);
}
