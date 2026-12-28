import type { Metadata } from "next";
import { AuthPanel } from "@/components/auth-panel";
import { WhichAccount } from "@/components/which-account";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create a support account", robots: { index: false } };

export default function SignupPage() {
  return (
    <AuthPanel title="Create a support account" lead={<WhichAccount />}>
      <SignupForm />
    </AuthPanel>
  );
}
