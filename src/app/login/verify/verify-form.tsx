"use client";

import { useState, type FormEvent } from "react";
import { button, field } from "@/components/form-styles";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export function VerifyForm({ next }: { next: string }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { mfa } = createBrowserSupabase().auth;
      const factors = await mfa.listFactors();
      if (factors.error) return setError(factors.error.message);
      const totp = factors.data.totp[0];
      if (!totp) return setError("No authenticator app is set up for this account.");
      const result = await mfa.challengeAndVerify({ factorId: totp.id, code: code.trim() });
      if (result.error) return setError(result.error.message);
      window.location.assign(next);
    } catch {
      setError("We could not reach the sign-in service. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <label className="block">
        6-digit code
        <input inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9 ]{6,7}" value={code} onChange={(e) => setCode(e.target.value)} className={field} />
      </label>
      <button type="submit" disabled={busy} className={button}>
        Verify
      </button>
    </form>
  );
}
