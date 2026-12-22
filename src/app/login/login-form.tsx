"use client";

import Link from "next/link";
import { useState } from "react";
import { button, field } from "@/components/form-styles";
import { useSubmit } from "@/components/use-submit";
import { authClient } from "@/lib/auth/client";
import { link } from "@/components/ui/styles";

export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, error, submit } = useSubmit(async () => {
    const { data, error } = await authClient.signIn.email({ email, password });
    if (error?.code === "EMAIL_NOT_VERIFIED") return "Confirm your email first. Check your inbox for the link; if none arrives, try again in an hour.";
    if (error) return error.message ?? "Sign-in failed.";
    // A full page load, so the server sees the new session cookie.
    const second = data && "twoFactorRedirect" in data;
    window.location.assign(second ? `/login/verify?next=${encodeURIComponent(next)}` : next);
    return null;
  });

  return (
    <div className="mt-6 space-y-4">
      {error && <p role="alert" className="text-danger">{error}</p>}
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          Email
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </label>
        <label className="block">
          Password
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </label>
        <button type="submit" disabled={busy} className={button}>Sign in</button>
      </form>
      <p className="text-sm"><Link className={link} href="/forgot-password">Forgot password?</Link></p>
      <p className="text-sm">New here? <Link className={link} href="/signup">Create an account</Link>.</p>
    </div>
  );
}
