"use client";

import Link from "next/link";
import { useState } from "react";
import { button, field } from "@/components/form-styles";
import { useSubmit } from "@/components/use-submit";
import { authClient } from "@/lib/auth/client";
import { link } from "@/components/ui/styles";

export function SignupForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await authClient.signUp.email({ name, email, password });
    if (error) return error.message ?? "Sign-up failed.";
    setSent(true);
    return null;
  });

  if (sent) return <p role="status" className="mt-6">Check your email for a link to confirm your address.</p>;
  return (
    <div className="mt-6 space-y-4">
      {error && <p role="alert" className="text-danger">{error}</p>}
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          Name
          <input required maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </label>
        <label className="block">
          Email
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </label>
        <label className="block">
          Password (at least 10 characters)
          <input type="password" required minLength={10} maxLength={128} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </label>
        <button type="submit" disabled={busy} className={button}>Create account</button>
      </form>
      <p className="text-sm">Already have an account? <Link className={link} href="/login">Sign in</Link>.</p>
    </div>
  );
}
