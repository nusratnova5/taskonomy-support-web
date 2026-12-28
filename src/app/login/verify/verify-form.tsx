"use client";

import { useState } from "react";
import { link } from "@/components/ui/styles";
import { button, field } from "@/components/form-styles";
import { useSubmit } from "@/components/use-submit";
import { authClient } from "@/lib/auth/client";

export function VerifyForm({ next }: { next: string }) {
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState(false);
  const { busy, error, errorId, described, submit } = useSubmit(async () => {
    const value = code.trim();
    const { error } = backup
      ? await authClient.twoFactor.verifyBackupCode({ code: value })
      : await authClient.twoFactor.verifyTotp({ code: value.replaceAll(" ", "") });
    if (error) return error.message ?? "That code did not work.";
    window.location.assign(next);
    return null;
  });

  return (
    <div className="mt-2 space-y-4">
      <p className="text-muted-foreground">
        {backup ? "Enter one of your backup codes." : "Enter the code from your authenticator app."}
      </p>
      {error && <p id={errorId} role="alert" className="text-danger">{error}</p>}
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          {backup ? "Backup code" : "6-digit code"}
          <input inputMode={backup ? "text" : "numeric"} autoComplete="one-time-code" aria-describedby={described} required value={code} onChange={(e) => setCode(e.target.value)} className={field} />
        </label>
        <button type="submit" disabled={busy} className={button}>Verify</button>
      </form>
      <button type="button" className={`text-sm ${link}`} onClick={() => { setBackup(!backup); setCode(""); }}>
        {backup ? "Use the authenticator app" : "Use a backup code"}
      </button>
    </div>
  );
}
