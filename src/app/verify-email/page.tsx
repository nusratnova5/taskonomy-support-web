import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { AuthPanel } from "@/components/auth-panel";
import { field } from "@/components/form-styles";
import { link } from "@/components/ui/styles";
import { confirm } from "./actions";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false }, referrer: "no-referrer" };

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <AuthPanel title="Confirm your email">
      <p className="mt-2 text-muted-foreground">Last step. Enter the password you chose when you signed up. We ask for it to make sure that you, and nobody else, set up this account.</p>
      <div className="mt-6">
        <Suspense fallback={<p className="late">Loading…</p>}>
          <Confirm searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="mt-4 text-sm">
        <Link href="/login" className={link}>Sign in</Link> · <Link href="/forgot-password" className={link}>Reset password</Link>
      </p>
    </AuthPanel>
  );
}

async function Confirm({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string") return <p role="alert">This link is not valid or has expired. Sign in to get a new one.</p>;
  return (
    <ActionForm action={confirm} submit="Confirm">
      <input type="hidden" name="token" value={token} />
      <label className="block">
        Password
        <input type="password" name="password" required autoComplete="current-password" className={field} />
      </label>
    </ActionForm>
  );
}
