import type { Database } from "./client";
import { normalizeEmail } from "./email";
import { users } from "./schema";

export async function upsertUser(
  db: Database,
  user: { id: string; email: string; name: string | null },
): Promise<void> {
  const values = { email: normalizeEmail(user.email), name: user.name };
  await db
    .insert(users)
    .values({ id: user.id, ...values })
    .onConflictDoUpdate({ target: users.id, set: { ...values, updatedAt: new Date() } });
}
