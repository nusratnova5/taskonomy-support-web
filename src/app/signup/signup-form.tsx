"use client";

import Link from "next/link";
import { useState } from "react";
import { button, field } from "@/components/form-styles";
import { buttonClass } from "@/components/ui/button";
import { useSubmit } from "@/components/use-submit";
import { authClient } from "@/lib/auth/client";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/auth/password";
import { HELP } from "@/lib/site";
import { link } from "@/components/ui/styles";

/** The site sends one address at most three account emails an hour: the first, and two more from here. */
const RESENDS = 2;

/** After signing up: what to do now, and what to do when no email comes. */
function CheckEmail({ email }: { email: string }) {
  const [resent, setResent] = useState(0);
  const { busy, error, submit } = useSubmit(async () => {
    const { error } = await authClient.sendVerificationEmail({ email });
    if (error) return error.message ?? "We could not send it. Please try again.";
    setResent((count) => count + 1);
    return null;
  });
  return (
    <div className="mt-6 space-y-4">
      <div role="status" className="space-y-4">
        <p className="font-medium">One more step: check your email.</p>
        <p>We sent a link to <span className="font-medium break-all">{email}</span>. Open it to confirm that the address is yours, then sign in.</p>
      </div>
      <p className="text-sm text-muted-foreground">Nothing there? It can take a few minutes. Look in your spam or junk folder too.</p>
      {error && <p role="alert" className="text-danger">{error}</p>}
      <p role="status" className="text-sm empty:m-0">{resent > 0 && !error ? "Sent again. Use the newest email." : ""}</p>
      {resent < RESENDS ? (
        <form onSubmit={submit}>
          <button type="submit" disabled={busy} className={buttonClass("secondary")}>{busy ? "Sending…" : "Send it again"}</button>
        </form>
      ) : (
        <p className="text-sm">Still nothing? <Link className={link} href={HELP}>Contact us</Link>.</p>
      )}
    </div>
  );
}

export function SignupForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, errorId, described, submit } = useSubmit(async () => {
    const { error } = await authClient.signUp.email({ name, email, password });
    if (error) return error.message ?? "Sign-up failed.";
    setSent(true);
    return null;
  });

  if (sent) return <CheckEmail email={email} />;
  return (
    <div className="mt-6 space-y-4">
      {error && <p id={errorId} role="alert" className="text-danger">{error}</p>}
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          Name
          <input required maxLength={100} autoComplete="name" aria-describedby={described} value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </label>
        <label className="block">
          Email
          <input type="email" required autoComplete="email" aria-describedby={described} value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </label>
        <label className="block">
          Choose a password (at least {MIN_PASSWORD} characters)
          <input type="password" required minLength={MIN_PASSWORD} maxLength={MAX_PASSWORD} autoComplete="new-password" aria-describedby={described} value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </label>
        <button type="submit" disabled={busy} className={button}>Create account</button>
      </form>
      <p className="text-sm">Already have a support account? <Link className={link} href="/login">Sign in</Link>.</p>
    </div>
  );
}
