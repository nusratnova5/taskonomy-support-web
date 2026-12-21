import type { Metadata } from "next";
import { AuthPanel } from "@/components/auth-panel";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function SignupPage() {
  return (
    <AuthPanel title="Create an account">
      <SignupForm />
    </AuthPanel>
  );
}
