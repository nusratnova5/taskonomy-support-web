"use client";

import { useId, useState, type FormEvent } from "react";
import { UNREACHABLE } from "@/lib/auth/client";

/** `task` returns the message to show, or null when it worked. */
export function useSubmit(task: () => Promise<string | null>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // The message is read out when it appears; fields point at it so it is also read when one is focused.
  const errorId = useId();
  const described = error ? errorId : undefined;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      setError((await task()) ?? "");
    } catch {
      setError(UNREACHABLE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, errorId, described, submit };
}
