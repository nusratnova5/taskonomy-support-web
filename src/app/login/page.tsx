import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { safeNext } from "@/lib/auth/redirect";
import { readSession } from "@/lib/auth/session";
import { supabaseConfig } from "@/lib/supabase/config";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <section className="mx-auto max-w-sm rounded-panel border border-border bg-surface p-6 sm:p-8">
      <h1 className="text-[1.875rem] leading-tight font-bold tracking-tight">Sign in</h1>
      <p className="mt-2 text-muted-foreground">Use your Taskonomy account.</p>
      <p className="mt-2 text-sm">
        Cannot sign in? <a href="/contact" className="underline">Contact us</a>.
      </p>
      <Suspense fallback={<p className="mt-6">Loading…</p>}>
        <Login searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Login({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  const session = await readSession();
  if (session.user) redirect(next);
  if (session.secondStepPending) redirect(`/login/verify?next=${encodeURIComponent(next)}`);
  if (!supabaseConfig()) {
    return <p role="alert" className="mt-6">Sign-in is not set up yet.</p>;
  }
  return <LoginForm next={next} linkFailed={params.error === "link"} />;
}
