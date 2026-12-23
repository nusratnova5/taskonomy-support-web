import { verifyJWT } from "better-auth/crypto";
import type { Database } from "@/db/client";
import { hit } from "@/db/rate-limit";
import { HOUR } from "@/lib/dates";
import type { Auth } from "./server";

export type Confirmation = "ok" | "bad-link" | "bad-password";

/**
 * A link alone does not confirm an address: someone else may have signed up with it,
 * and the owner of the mailbox does not know the password they chose.
 */
export async function confirmEmail(auth: Auth, db: Database, token: string, password: string): Promise<Confirmation> {
  const context = await auth.$context;
  const payload = await verifyJWT<{ email?: string }>(token, context.secret);
  if (!payload?.email) return "bad-link";
  if (!(await hit(db, `confirm:${payload.email}`, 10, HOUR / 4))) return "bad-password";
  const found = await context.internalAdapter.findUserByEmail(payload.email, { includeAccounts: true });
  const hash = found?.accounts.find((account) => account.providerId === "credential")?.password;
  if (!hash) return "bad-link";
  if (!(await context.password.verify({ hash, password }))) return "bad-password";
  await auth.api.verifyEmail({ query: { token } });
  return "ok";
}
