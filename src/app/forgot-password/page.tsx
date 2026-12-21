import type { Metadata } from "next";
import Link from "next/link";
import { AuthPanel } from "@/components/auth-panel";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthPanel title="Forgot password">
      <ForgotForm />
      <p className="mt-4 text-sm"><Link href="/login" className="underline">Back to sign in</Link></p>
    </AuthPanel>
  );
}
