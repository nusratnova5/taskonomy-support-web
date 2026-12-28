"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { button, field } from "@/components/form-styles";
import { useSubmit } from "@/components/use-submit";
import { authClient } from "@/lib/auth/client";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/auth/password";

export function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const router = useRouter();
  const { busy, error, errorId, described, submit } = useSubmit(async () => {
    const { error } = await authClient.resetPassword({ newPassword: password, token });
    if (error?.code === "INVALID_TOKEN") return "This link is not valid or has expired.";
    if (error) return error.message ?? "That did not work. Please try again.";
    router.push("/login?reset=1");
    return null;
  });

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      {error && <p id={errorId} role="alert" className="text-danger">{error}</p>}
      <label className="block">
        New password (at least {MIN_PASSWORD} characters)
        <input type="password" required minLength={MIN_PASSWORD} maxLength={MAX_PASSWORD} autoComplete="new-password" aria-describedby={described} value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
      </label>
      <button type="submit" disabled={busy} className={button}>Change password</button>
    </form>
  );
}
