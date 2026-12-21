import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthPanel } from "@/components/auth-panel";
import { safeNext } from "@/lib/auth/redirect";
import { getSessionUser } from "@/lib/auth/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthPanel title="Sign in">
      <p className="mt-2 text-muted-foreground">Use your Taskonomy Support account.</p>
      <p className="mt-2 text-sm">
        Cannot sign in? <a href="/contact" className="underline">Contact us</a>.
      </p>
      <Suspense fallback={<p className="mt-6">Loading…</p>}>
        <Login searchParams={searchParams} />
      </Suspense>
    </AuthPanel>
  );
}

const NOTICES: Record<string, string> = {
  confirmed: "Your email is confirmed. Sign in to continue.",
  reset: "Your password is changed. Sign in with the new one.",
};

async function Login({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  if (await getSessionUser()) redirect(next);
  const notice = NOTICES[Object.keys(NOTICES).find((key) => params[key]) ?? ""];
  return (
    <>
      {notice && <p role="status" className="mt-6">{notice}</p>}
      <LoginForm next={next} />
    </>
  );
}
