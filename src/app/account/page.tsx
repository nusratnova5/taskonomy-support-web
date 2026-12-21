import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { Suspense } from "react";
import { getAgentRole } from "@/db/agents";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { PasswordForm, SecondStep } from "./forms";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default function AccountPage() {
  return (
    <section className="mx-auto max-w-sm">
      <h1 className="text-[1.875rem] leading-tight font-bold tracking-tight">Account</h1>
      <Suspense fallback={<p className="mt-4">Loading…</p>}>
        <Account />
      </Suspense>
    </section>
  );
}

async function Account() {
  const user = await requireUser("/account");
  const db = getDb();
  const [role, [row]] = await Promise.all([
    getAgentRole(db, user.email),
    db.select({ secondStep: users.twoFactorEnabled }).from(users).where(eq(users.id, user.id)),
  ]);
  return (
    <>
      <p className="mt-2 break-words text-muted-foreground">{user.email}</p>
      <h2 className="mt-8 text-[1.0625rem] font-bold">Change password</h2>
      <PasswordForm />
      {role && (
        <>
          <h2 className="mt-8 text-[1.0625rem] font-bold">Two-step sign-in</h2>
          <SecondStep enabled={Boolean(row?.secondStep)} />
        </>
      )}
    </>
  );
}
