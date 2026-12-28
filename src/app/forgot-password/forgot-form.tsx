"use client";

import { useState } from "react";
import { button, field } from "@/components/form-styles";
import { useSubmit } from "@/components/use-submit";
import { authClient } from "@/lib/auth/client";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, errorId, described, submit } = useSubmit(async () => {
    const { error } = await authClient.requestPasswordReset({ email });
    if (error) return error.message ?? "That did not work. Please try again.";
    setSent(true);
    return null;
  });

  if (sent) return <p role="status" className="mt-6">If that address has a support account, we have sent it a link. It can take a few minutes, so check your spam folder too.</p>;
  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      {error && <p id={errorId} role="alert" className="text-danger">{error}</p>}
      <label className="block">
        Email
        <input type="email" required autoComplete="email" aria-describedby={described} value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </label>
      <button type="submit" disabled={busy} className={button}>Send reset link</button>
    </form>
  );
}
