import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthPanel } from "@/components/auth-panel";
import { link } from "@/components/ui/styles";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthPanel title="Choose a new password">
      <Suspense fallback={<p className="mt-6 late">Loading…</p>}>
        <Reset searchParams={searchParams} />
      </Suspense>
      <p className="mt-4 text-sm"><Link href="/forgot-password" className={link}>Ask for a new link</Link></p>
    </AuthPanel>
  );
}

async function Reset({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string") return <p role="alert" className="mt-6">This link is not valid or has expired.</p>;
  return <ResetForm token={token} />;
}
