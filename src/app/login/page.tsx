import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthPanel } from "@/components/auth-panel";
import { CONTINUE, requestedNext, signInReason } from "@/lib/auth/redirect";
import { getSessionUser } from "@/lib/auth/session";
import { formLead, link } from "@/components/ui/styles";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthPanel title="Sign in">
      <p className={formLead}>
        <Suspense>
          <Reason searchParams={searchParams} />
        </Suspense>
        Use your Taskonomy Support account.
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Cannot sign in? <Link href="/contact" className={link}>Contact us</Link>.
      </p>
      <Suspense fallback={<p className="mt-6 late">Loading…</p>}>
        <Login searchParams={searchParams} />
      </Suspense>
    </AuthPanel>
  );
}

const NOTICES: Record<string, string> = {
  confirmed: "Your email is confirmed. Sign in to continue.",
  reset: "Your password is changed. Sign in with the new one.",
};

type Props = Pick<PageProps<"/login">, "searchParams">;

const asked = (next: string | string[] | undefined) => requestedNext(typeof next === "string" ? next : null);

async function Reason({ searchParams }: Props) {
  const reason = signInReason(asked((await searchParams).next));
  return reason && `${reason} `;
}

async function Login({ searchParams }: Props) {
  const params = await searchParams;
  const next = asked(params.next) ?? CONTINUE;
  if (await getSessionUser()) redirect(next);
  const notice = NOTICES[Object.keys(NOTICES).find((key) => params[key]) ?? ""];
  return (
    <>
      {notice && <p role="status" className="mt-6">{notice}</p>}
      <LoginForm next={next} />
    </>
  );
}
