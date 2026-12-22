import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { hashVisitor } from "@/db/chats";

export const VISITOR_COOKIE = "chat_visitor";
const YEAR = 60 * 60 * 24 * 365;
const VALID = /^[A-Za-z0-9_-]{32,64}$/;

/** The hash of this visitor's token, or null if they have none yet. */
export async function readVisitorHash(): Promise<string | null> {
  const token = (await cookies()).get(VISITOR_COOKIE)?.value;
  return token && VALID.test(token) ? hashVisitor(token) : null;
}

/** For a server action: gives the visitor a token the first time. Only the hash is stored. */
export async function ensureVisitorHash(): Promise<string> {
  const existing = await readVisitorHash();
  if (existing) return existing;
  const token = randomBytes(32).toString("base64url");
  (await cookies()).set(VISITOR_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: YEAR,
  });
  return hashVisitor(token);
}
