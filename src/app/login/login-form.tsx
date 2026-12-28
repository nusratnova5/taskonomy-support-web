"use client";

import Link from "next/link";
import { useState } from "react";
import { button, field } from "@/components/form-styles";
import { useSubmit } from "@/components/use-submit";
import { HELP } from "@/lib/site";
import { authClient } from "@/lib/auth/client";
import { link } from "@/components/ui/styles";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, error, errorId, described, submit } = useSubmit(async () => {
    const { data, error } = await authClient.signIn.email({ email, password });
    // Trying to sign in sends the link again, up to three an hour, so this does not promise a new one.
    if (error?.code === "EMAIL_NOT_VERIFIED") return "Confirm your email first. Look for our newest email in your inbox and your spam folder. If nothing arrives in a few minutes, contact us below.";
    if (error?.code === "INVALID_EMAIL_OR_PASSWORD") return "That email and password do not match a support account. Your Taskonomy app password does not work here. Reset your support password, or create a support account below.";
    if (error) return error.message ?? "Sign-in failed.";
    // A full page load, so the server sees the new session cookie.
    const second = data && "twoFactorRedirect" in data;
    window.location.assign(second ? `/login/verify?next=${encodeURIComponent(next)}` : next);
    return null;
  });

  return (
    <div className="mt-6 space-y-4">
      {error && <p id={errorId} role="alert" className="text-danger">{error}</p>}
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          Email
          <input type="email" required autoComplete="email" aria-describedby={described} value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </label>
        <label className="block">
          Password
          <input type="password" required autoComplete="current-password" aria-describedby={described} value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </label>
        <button type="submit" disabled={busy} className={button}>Sign in</button>
      </form>
      <p className="text-sm"><Link className={`${link} inline-block py-2`} href="/forgot-password">Forgot password?</Link></p>
      <p className="text-sm">No support account yet? <Link className={link} href="/signup">Create one</Link>.</p>
      <p className="text-sm">Cannot sign in? <Link className={link} href={HELP}>Contact us without an account</Link>.</p>
    </div>
  );
}
