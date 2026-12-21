import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOut } from "@/lib/auth/actions";
import { safeNext } from "@/lib/auth/redirect";
import { readSession } from "@/lib/auth/session";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = { title: "Two-step sign-in", robots: { index: false } };

export default function VerifyPage({ searchParams }: PageProps<"/login/verify">) {
  return (
    <section className="mx-auto max-w-sm rounded-panel border border-border bg-surface p-6 sm:p-8">
      <h1 className="text-[1.875rem] leading-tight font-bold tracking-tight">Two-step sign-in</h1>
      <p className="mt-2 text-muted-foreground">Enter the code from your authenticator app.</p>
      <Suspense fallback={<p className="mt-6">Loading…</p>}>
        <Verify searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Verify({ searchParams }: Pick<PageProps<"/login/verify">, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  const session = await readSession();
  if (session.user) redirect(next);
  if (!session.secondStepPending) redirect(`/login?next=${encodeURIComponent(next)}`);
  return (
    <>
      <VerifyForm next={next} />
      <form action={signOut} className="mt-4">
        <button type="submit" className="text-sm underline">
          Use a different account
        </button>
      </form>
    </>
  );
}
