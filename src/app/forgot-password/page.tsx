import type { Metadata } from "next";
import Link from "next/link";
import { AuthPanel } from "@/components/auth-panel";
import { formLead, link } from "@/components/ui/styles";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthPanel title="Forgot password">
      <p className={formLead}>This is for your support account. Forgot the password for the Taskonomy app? <Link href="https://dash.taskonomy.app/" className={link}>Reset it in the app</Link>.</p>
      <ForgotForm />
      <p className="mt-4 text-sm"><Link href="/login" className={link}>Back to sign in</Link></p>
    </AuthPanel>
  );
}
