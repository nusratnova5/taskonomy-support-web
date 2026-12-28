"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { toDataURL } from "qrcode";
import { useState } from "react";
import { button, field } from "@/components/form-styles";
import { useSubmit } from "@/components/use-submit";
import { authClient } from "@/lib/auth/client";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/auth/password";

function Password({ label, value, onChange, fresh, described }: { label: string; value: string; onChange: (value: string) => void; fresh?: boolean; described?: string }) {
  return (
    <label className="block">
      {label}
      <input type="password" required minLength={fresh ? MIN_PASSWORD : undefined} maxLength={MAX_PASSWORD} autoComplete={fresh ? "new-password" : "current-password"} aria-describedby={described} value={value} onChange={(e) => onChange(e.target.value)} className={field} />
    </label>
  );
}

export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [done, setDone] = useState(false);
  const { busy, error, errorId, described, submit } = useSubmit(async () => {
    setDone(false);
    const { error } = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
    if (error) return error.message ?? "That did not work. Please try again.";
    setCurrent("");
    setNext("");
    setDone(true);
    return null;
  });

  return (
    <form onSubmit={submit} className="mt-3 space-y-4">
      {error && <p id={errorId} role="alert" className="text-danger">{error}</p>}
      <p role="status" className="empty:m-0">{done && "Password changed. Other devices are signed out."}</p>
      <Password label="Current password" value={current} onChange={setCurrent} described={described} />
      <Password label={`New password (at least ${MIN_PASSWORD} characters)`} value={next} onChange={setNext} fresh described={described} />
      <button type="submit" disabled={busy} className={button}>Change password</button>
    </form>
  );
}

type Setup = { qr: string; key: string; backupCodes: string[] };

export function SecondStep({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<Setup | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const { busy, error, errorId, described, submit } = useSubmit(async () => {
    const failed = "That did not work. Please try again.";
    if (setup) {
      const { error } = await authClient.twoFactor.verifyTotp({ code: code.replaceAll(" ", "") });
      if (error) return error.message ?? failed;
      setCodes(setup.backupCodes);
      setSetup(null);
    } else if (enabled) {
      const { error } = await authClient.twoFactor.disable({ password });
      if (error) return error.message ?? failed;
    } else {
      const { data, error } = await authClient.twoFactor.enable({ password });
      if (error || !data || !("totpURI" in data)) return error?.message ?? failed;
      const key = new URL(data.totpURI).searchParams.get("secret") ?? "";
      setSetup({ qr: await toDataURL(data.totpURI), key, backupCodes: data.backupCodes });
      setPassword("");
      return null;
    }
    setPassword("");
    setCode("");
    router.refresh();
    return null;
  });

  return (
    <div className="mt-3 space-y-4">
      {codes && (
        <div role="status" className="space-y-2">
          <p>Two-step sign-in is on. Keep these backup codes somewhere safe. Each works once, and they are not shown again.</p>
          <ul className="grid grid-cols-2 gap-1 font-mono text-sm">
            {codes.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      )}
      {error && <p id={errorId} role="alert" className="text-danger">{error}</p>}
      <form onSubmit={submit} className="space-y-4">
        {setup ? (
          <>
            <p>Scan this with your authenticator app, then enter the code it shows.</p>
            <Image src={setup.qr} alt="QR code for your authenticator app" width={180} height={180} unoptimized className="rounded-control" />
            <p className="text-sm break-all">Or type this key: <span className="font-mono">{setup.key}</span></p>
            <label className="block">
              6-digit code
              <input inputMode="numeric" autoComplete="one-time-code" aria-describedby={described} required value={code} onChange={(e) => setCode(e.target.value)} className={field} />
            </label>
          </>
        ) : (
          <>
            <p className="text-muted-foreground">{enabled ? "On. Enter your password to turn it off." : "Off. Enter your password to set it up."}</p>
            <Password label="Password" value={password} onChange={setPassword} described={described} />
          </>
        )}
        <button type="submit" disabled={busy} className={button}>
          {setup ? "Confirm code" : enabled ? "Turn off" : "Set up"}
        </button>
      </form>
    </div>
  );
}
