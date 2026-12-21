"use client";

import { useState, type FormEvent } from "react";
import { emailCodeError } from "@/lib/auth/email-code";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { button, field, secondaryButton } from "@/components/form-styles";

type Mode = "password" | "code" | "verify";

export function LoginForm({ next, linkFailed }: { next: string; linkFailed: boolean }) {
  const [mode, setMode] = useState<Mode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(linkFailed ? "That sign-in link did not work. Please try again, or sign in with an email code." : "");

  const callback = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  // A full page load, so the server sees the new session cookie.
  const done = () => window.location.assign(next);

  async function run(task: () => Promise<string | null>) {
    setBusy(true);
    setError("");
    try {
      setError((await task()) ?? "");
    } catch {
      setError("We could not reach the sign-in service. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const { auth } = createBrowserSupabase();
      if (mode === "password") {
        const { error } = await auth.signInWithPassword({ email, password });
        if (error) return error.message;
        done();
      } else if (mode === "code") {
        const { error } = await auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo: callback() },
        });
        const message = emailCodeError(error);
        if (message) return message;
        setMode("verify");
      } else {
        const { error } = await auth.verifyOtp({ email, token: code.trim(), type: "email" });
        if (error) return error.message;
        done();
      }
      return null;
    });
  }

  const google = () =>
    run(async () => {
      const { error } = await createBrowserSupabase().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callback() },
      });
      return error?.message ?? null;
    });

  return (
    <div className="mt-6 space-y-4">
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {/* Always present, so screen readers announce the text when it appears. */}
      <p role="status">
        {mode === "verify" && "If that address has an account, we have sent a code."}
      </p>
      <form onSubmit={submit} className="space-y-4">
        {mode !== "verify" && (
          <label className="block">
            Email
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
          </label>
        )}
        {mode === "password" && (
          <label className="block">
            Password
            <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
          </label>
        )}
        {mode === "verify" && (
          <label className="block">
            Code from the email
            <input autoFocus inputMode="numeric" required autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} className={field} />
          </label>
        )}
        <button type="submit" disabled={busy} className={button}>
          {mode === "code" ? "Email me a code" : "Sign in"}
        </button>
      </form>
      {mode === "verify" && (
        <button type="button" className="block text-sm underline" onClick={() => setMode("code")}>
          Send a new code
        </button>
      )}
      <button type="button" className="block text-sm underline" onClick={() => setMode(mode === "password" ? "code" : "password")}>
        {mode === "password" ? "Sign in with an email code instead" : "Sign in with a password instead"}
      </button>
      <button type="button" disabled={busy} onClick={google} className={secondaryButton}>
        Continue with Google
      </button>
      <p className="text-sm">
        <a className="underline" href="https://taskonomy.app/auth?mode=forgot-password">
          Forgot password?
        </a>
      </p>
    </div>
  );
}
