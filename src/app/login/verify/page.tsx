import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthPanel } from "@/components/auth-panel";
import { CONTINUE, requestedNext } from "@/lib/auth/redirect";
import { getSessionUser } from "@/lib/auth/session";
import { link } from "@/components/ui/styles";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = { title: "Two-step sign-in", robots: { index: false } };

export default function VerifyPage({ searchParams }: PageProps<"/login/verify">) {
  return (
    <AuthPanel title="Two-step sign-in">
      <Suspense fallback={<p className="mt-6 late">Loading…</p>}>
        <Verify searchParams={searchParams} />
      </Suspense>
      <p className="mt-4 text-sm"><Link href="/login" className={link}>Start again</Link></p>
    </AuthPanel>
  );
}

async function Verify({ searchParams }: Pick<PageProps<"/login/verify">, "searchParams">) {
  const params = await searchParams;
  const next = requestedNext(typeof params.next === "string" ? params.next : null) ?? CONTINUE;
  if (await getSessionUser()) redirect(next);
  return <VerifyForm next={next} />;
}
