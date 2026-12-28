import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthPanel } from "@/components/auth-panel";
import { CONTINUE, requestedNext, signInReason } from "@/lib/auth/redirect";
import { getSessionUser } from "@/lib/auth/session";
import { WhichAccount } from "@/components/which-account";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in to support", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthPanel
      title="Sign in to support"
      lead={
        <>
          <Suspense>
            <Reason searchParams={searchParams} />
          </Suspense>
          <WhichAccount />
        </>
      }
    >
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
  return reason && <p className="mt-2 font-medium">{reason}</p>;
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
